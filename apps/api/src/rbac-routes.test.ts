/**
 * Safety net: every route behind `authenticate` must also declare a permission
 * (requirePermission(...) or anyUser). Fails with the list of offending routes.
 */
import { describe, expect, mock, test } from "bun:test";
import RealFastify from "fastify";
import { ALL_PERMISSIONS } from "@wareflow/shared";

if (!process.env.DATABASE_URL?.endsWith("/wareflow_test")) {
  throw new Error("Refusing to run: DATABASE_URL must point at wareflow_test");
}

type Route = { method: string | string[]; url: string; preHandler?: unknown };
const routes: Route[] = [];
const realFastify = RealFastify; // capture before mock.module replaces the live binding
const realNs = { ...(await import("fastify")) };

// buildApp() creates the Fastify instance internally; wrap the factory so an onRoute hook is
// registered before any route (hooks added on the root apply to every encapsulated plugin).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const wrapped = (opts?: any) => {
  const app = realFastify(opts);
  app.addHook("onRoute", (r) => void routes.push(r as Route));
  return app;
};
mock.module("fastify", () => ({ ...realNs, default: wrapped }));

const { buildApp } = await import("@/app");
const { authenticate } = await import("@/infra/auth.middleware");

const handlers = (r: Route) =>
  (Array.isArray(r.preHandler) ? r.preHandler : r.preHandler ? [r.preHandler] : []) as Array<
    ((...a: never[]) => unknown) & { permission?: string }
  >;
const label = (r: Route) => `${[r.method].flat().join("|")} ${r.url}`;

describe("every authenticated route is permission-guarded", async () => {
  const app = await buildApp();
  await app.ready();
  const authed = routes.filter((r) => handlers(r).includes(authenticate as never));

  test("routes were collected", () => {
    expect(routes.length).toBeGreaterThan(100);
    expect(authed.length).toBeGreaterThan(100);
  });

  test("each has requirePermission(...) or anyUser", () => {
    const offenders = authed
      .filter((r) => !handlers(r).some((h) => typeof h.permission === "string"))
      .map(label);
    if (offenders.length)
      console.log(`Unguarded routes (${offenders.length}):\n${offenders.join("\n")}`);
    expect(offenders).toEqual([]);
  });

  test("every declared permission is in ALL_PERMISSIONS (or '*')", () => {
    const bad = authed.flatMap((r) =>
      handlers(r)
        .filter(
          (h) =>
            typeof h.permission === "string" &&
            h.permission !== "*" &&
            !(ALL_PERMISSIONS as readonly string[]).includes(h.permission),
        )
        .map((h) => `${label(r)} -> ${h.permission}`),
    );
    expect(bad).toEqual([]);
  });

  test("users and roles routes exist and are guarded by their areas", () => {
    const perms = (prefix: string) =>
      authed
        .filter((r) => r.url.startsWith(prefix))
        .flatMap((r) => handlers(r).map((h) => h.permission))
        .filter(Boolean);
    expect(perms("/api/users").length).toBeGreaterThan(0);
    expect(perms("/api/roles").length).toBeGreaterThan(0);
    expect(perms("/api/users").every((p) => p === "users.view" || p === "users.manage")).toBe(true);
    expect(perms("/api/roles").every((p) => p === "roles.view" || p === "roles.manage")).toBe(true);
  });
});
