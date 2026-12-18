/**
 * RBAC end-to-end through HTTP (app.inject with real JWTs). Written against the contract in
 * specs/users-rbac-plan.md; runs against wareflow_test as the restricted app role.
 */
import { WEBHOOK_EVENTS } from "./modules/webhooks/webhooks.events";
import { beforeAll, describe, expect, test } from "bun:test";
import { ALL_PERMISSIONS, STARTER_ROLES, type Permission } from "@wareflow/shared";
import { rateLimitConfig } from "@/config/rate-limit";
import { login, register } from "@/modules/auth/auth.service";

if (!process.env.DATABASE_URL?.endsWith("/wareflow_test")) {
  throw new Error("Refusing to run: DATABASE_URL must point at wareflow_test");
}

// All requests share one IP; lift the limiters so the matrix isn't throttled.
for (const k of Object.keys(rateLimitConfig) as (keyof typeof rateLimitConfig)[]) {
  (rateLimitConfig[k] as { max: number }).max = 1_000_000;
}
const { buildApp } = await import("@/app");

const PASSWORD = "Passw0rd!x";
const log = { info: () => {}, warn: () => {} };
const run = crypto.randomUUID().slice(0, 8);
const email = (tag: string) =>
  `${tag}-${run}-${crypto.randomUUID().slice(0, 4)}@example.test`.toLowerCase();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;
let app: Awaited<ReturnType<typeof buildApp>>;

async function call(token: string | null, method: string, url: string, payload?: unknown) {
  const res = await app.inject({
    method: method as "GET",
    url,
    headers: token ? { authorization: `Bearer ${token}` } : {},
    ...(payload !== undefined ? { payload: payload as object } : {}),
  });
  let body: Json = null;
  try {
    body = res.json();
  } catch {
    /* empty body */
  }
  return { status: res.statusCode, body, data: body?.data as Json };
}
const list = (d: Json): Json[] =>
  Array.isArray(d) ? d : (d?.items ?? d?.data ?? d?.users ?? d?.roles ?? []);
const ok = (s: number) => s >= 200 && s < 300;
const BLOCKED = [400, 403, 409];

type Company = {
  orgId: string;
  owner: { id: string; token: string; email: string };
  roleId: Record<string, string>;
};
async function tokenFor(e: string, password = PASSWORD): Promise<string> {
  return (await login({ identifier: e, password })).accessToken;
}

async function mkCompany(tag: string): Promise<Company> {
  const e = email(`${tag}-owner`);
  const r = await register(
    {
      organizationName: `RBAC ${tag} ${run}`,
      firstName: "Own",
      lastName: tag,
      email: e,
      password: PASSWORD,
    },
    log,
  );
  const token = r.accessToken;
  const roles = await call(token, "GET", "/api/roles");
  const roleId: Record<string, string> = {};
  for (const x of list(roles.data)) roleId[x.name] = x.id;
  return { orgId: r.user.organization.id, owner: { id: r.user.id, token, email: e }, roleId };
}

async function mkUser(c: Company, roleName: string, tag = roleName.replace(/\s/g, "")) {
  const e = email(tag);
  const res = await call(c.owner.token, "POST", "/api/users", {
    firstName: "U",
    lastName: tag,
    email: e,
    roleId: c.roleId[roleName],
    password: PASSWORD,
  });
  expect(ok(res.status)).toBe(true);
  return { id: res.data.id as string, email: e, token: await tokenFor(e) };
}

let co: Company; // company 1
let co2: Company; // company 2
const u: Record<string, { id: string; email: string; token: string }> = {};
const STARTERS = STARTER_ROLES.map((r) => r.name);

beforeAll(async () => {
  app = await buildApp();
  await app.ready();
  co = await mkCompany("c1");
  co2 = await mkCompany("c2");
  for (const n of STARTERS) u[n] = await mkUser(co, n);
});

const AREA_ROUTES: [Permission, string][] = [
  ["products.view", "/api/products"],
  ["inventory.view", "/api/inventory/stock-overview"],
  ["warehouses.view", "/api/warehouses"],
  ["suppliers.view", "/api/purchases/suppliers"],
  ["purchase_orders.view", "/api/purchases/purchase-orders"],
  ["goods_received.view", "/api/purchases/goods-receipts"],
  ["purchase_returns.view", "/api/purchases/returns"],
  ["customers.view", "/api/sales/customers"],
  ["quotations.view", "/api/sales/quotations"],
  ["sales_orders.view", "/api/sales/orders"],
  ["bom.view", "/api/bom"],
  ["dashboard.view", "/api/dashboard/overview"],
  ["settings.view", "/api/settings/company"],
  ["users.view", "/api/users"],
  ["roles.view", "/api/roles"],
];

describe("permission matrix: starter roles x areas", () => {
  test("unauthenticated -> 401", async () => {
    expect((await call(null, "GET", "/api/products")).status).toBe(401);
  });

  for (const role of STARTER_ROLES) {
    describe(role.name, () => {
      for (const [perm, url] of AREA_ROUTES) {
        const allowed = role.permissions.includes(perm);
        test(`GET ${url} -> ${allowed ? "200" : "403"}`, async () => {
          const res = await call(u[role.name]!.token, "GET", url);
          expect(res.status).toBe(allowed ? 200 : 403);
          if (!allowed) expect(res.body?.message).toMatch(/^You don't have permission to /);
        });
      }
    });
  }

  test("Owner can GET every area", async () => {
    for (const [, url] of AREA_ROUTES)
      expect([url, (await call(co.owner.token, "GET", url)).status]).toEqual([url, 200]);
  });

  test("403 message names action and area", async () => {
    const res = await call(u.Viewer!.token, "POST", "/api/sales/customers", { name: "x" });
    expect(res.status).toBe(403);
    expect(res.body.message).toBe("You don't have permission to create customers");
  });

  test("writes: POST customer", async () => {
    const mk = (t: string) =>
      call(t, "POST", "/api/sales/customers", {
        name: `Cust ${run} ${crypto.randomUUID().slice(0, 4)}`,
      });
    expect((await mk(u.Viewer!.token)).status).toBe(403);
    expect((await mk(u["Warehouse staff"]!.token)).status).toBe(403);
    expect(ok((await mk(u.Manager!.token)).status)).toBe(true);
    expect(ok((await mk(u.Admin!.token)).status)).toBe(true);
    expect(ok((await mk(co.owner.token)).status)).toBe(true);
  });

  test("writes: Viewer cannot create warehouse/product; Manager cannot manage users or edit settings", async () => {
    expect((await call(u.Viewer!.token, "POST", "/api/warehouses", { name: "W" })).status).toBe(
      403,
    );
    expect((await call(u.Viewer!.token, "POST", "/api/products", { name: "P" })).status).toBe(403);
    expect(
      (
        await call(u.Manager!.token, "POST", "/api/users", {
          firstName: "a",
          lastName: "b",
          email: email("x"),
          roleId: co.roleId.Viewer,
          password: PASSWORD,
        })
      ).status,
    ).toBe(403);
    expect(
      (await call(u.Manager!.token, "PUT", "/api/settings/company", { name: "Z" })).status,
    ).toBe(403);
  });
});

describe("/api/auth/me", () => {
  test("returns permissions matching the role", async () => {
    for (const role of STARTER_ROLES) {
      const me = await call(u[role.name]!.token, "GET", "/api/auth/me");
      expect(me.status).toBe(200);
      const perms: string[] = me.data.permissions ?? me.data.user?.permissions;
      expect([...perms].sort()).toEqual([...role.permissions].sort());
    }
  });
  test("Owner gets every permission", async () => {
    const me = await call(co.owner.token, "GET", "/api/auth/me");
    const perms: string[] = me.data.permissions ?? me.data.user?.permissions;
    expect([...perms].sort()).toEqual([...ALL_PERMISSIONS].sort());
  });
  test("login returns permissions", async () => {
    const r = await login({ identifier: u.Viewer!.email, password: PASSWORD });
    expect([...r.user.permissions].sort()).toEqual(
      [...STARTER_ROLES.find((x) => x.name === "Viewer")!.permissions].sort(),
    );
  });
});

describe("guard rails", () => {
  test("cannot deactivate yourself", async () => {
    for (const who of [u.Admin!, co.owner]) {
      const res = await call(who.token, "PATCH", `/api/users/${who.id}`, { isActive: false });
      expect(BLOCKED).toContain(res.status);
    }
    expect((await call(co.owner.token, "GET", "/api/auth/me")).status).toBe(200);
  });

  test("cannot change your own role", async () => {
    const adminSelf = await call(u.Admin!.token, "PATCH", `/api/users/${u.Admin!.id}`, {
      roleId: co.roleId.Viewer,
    });
    expect(BLOCKED).toContain(adminSelf.status);
    const ownerSelf = await call(co.owner.token, "PATCH", `/api/users/${co.owner.id}`, {
      roleId: co.roleId.Admin,
    });
    expect(BLOCKED).toContain(ownerSelf.status);
  });

  test("last active Owner cannot be deactivated or demoted (by anyone)", async () => {
    // only an Owner may touch an Owner, and an Owner may not touch self => with one Owner it is unreachable
    expect(BLOCKED).toContain(
      (await call(u.Admin!.token, "PATCH", `/api/users/${co.owner.id}`, { isActive: false }))
        .status,
    );
    expect(BLOCKED).toContain(
      (
        await call(u.Admin!.token, "PATCH", `/api/users/${co.owner.id}`, {
          roleId: co.roleId.Viewer,
        })
      ).status,
    );
    const me = await call(co.owner.token, "GET", "/api/auth/me");
    expect(me.status).toBe(200);
  });

  test("with two Owners, one may demote the other, leaving the last one protected", async () => {
    const c = await mkCompany("twoowner");
    const second = await mkUser(c, "Admin", "second");
    const promote = await call(c.owner.token, "PATCH", `/api/users/${second.id}`, {
      roleId: c.roleId.Owner,
    });
    expect(ok(promote.status)).toBe(true);
    const demote = await call(second.token, "PATCH", `/api/users/${c.owner.id}`, {
      roleId: c.roleId.Viewer,
    });
    expect(ok(demote.status)).toBe(true);
    // second is now the last Owner: cannot deactivate/demote self, and demoted first owner can't touch them
    expect(BLOCKED).toContain(
      (await call(second.token, "PATCH", `/api/users/${second.id}`, { isActive: false })).status,
    );
    expect([403, 400, 409]).toContain(
      (await call(c.owner.token, "PATCH", `/api/users/${second.id}`, { isActive: false })).status,
    );
  });

  test("Admin cannot assign the Owner role (create or edit)", async () => {
    const create = await call(u.Admin!.token, "POST", "/api/users", {
      firstName: "o",
      lastName: "o",
      email: email("own"),
      roleId: co.roleId.Owner,
      password: PASSWORD,
    });
    expect(create.status).toBe(403);
    const edit = await call(u.Admin!.token, "PATCH", `/api/users/${u.Viewer!.id}`, {
      roleId: co.roleId.Owner,
    });
    expect(edit.status).toBe(403);
  });

  test("Admin cannot edit or reset an Owner", async () => {
    expect(
      (await call(u.Admin!.token, "PATCH", `/api/users/${co.owner.id}`, { firstName: "Hax" }))
        .status,
    ).toBe(403);
    expect(
      (
        await call(u.Admin!.token, "POST", `/api/users/${co.owner.id}/reset-password`, {
          password: "Hacked1234!x",
        })
      ).status,
    ).toBe(403);
    // owner's password unchanged
    expect(
      (await login({ identifier: co.owner.email, password: PASSWORD })).accessToken,
    ).toBeTruthy();
  });

  test("Owner can reset a user's password; new password works", async () => {
    const x = await mkUser(co, "Viewer", "resetme");
    const res = await call(co.owner.token, "POST", `/api/users/${x.id}/reset-password`, {
      password: "Newpassw0rd!y",
    });
    expect(ok(res.status)).toBe(true);
    expect(await tokenFor(x.email, "Newpassw0rd!y")).toBeTruthy();
  });

  test("escalation: users.manage + roles.manage cannot create a role with products.delete or assign Admin", async () => {
    const mgr = await call(co.owner.token, "POST", "/api/roles", {
      name: `UserAdmin ${run}`,
      permissions: ["users.view", "users.manage", "roles.view", "roles.manage"],
    });
    expect(ok(mgr.status)).toBe(true);
    const roleId = mgr.data.id as string;
    const e = email("ua");
    const created = await call(co.owner.token, "POST", "/api/users", {
      firstName: "U",
      lastName: "A",
      email: e,
      roleId,
      password: PASSWORD,
    });
    expect(ok(created.status)).toBe(true);
    const t = await tokenFor(e);

    const bad = await call(t, "POST", "/api/roles", {
      name: `Esc ${run}`,
      permissions: ["products.view", "products.delete"],
    });
    expect(bad.status).toBe(403);
    const good = await call(t, "POST", "/api/roles", {
      name: `Sub ${run}`,
      permissions: ["users.view"],
    });
    expect(ok(good.status)).toBe(true);

    // cannot add a permission to an existing role beyond own
    const patch = await call(t, "PATCH", `/api/roles/${good.data.id}`, {
      permissions: ["users.view", "products.delete"],
    });
    expect(patch.status).toBe(403);

    // cannot assign Admin (more than own), on create or edit
    const mkAdmin = await call(t, "POST", "/api/users", {
      firstName: "x",
      lastName: "y",
      email: email("adm"),
      roleId: co.roleId.Admin,
      password: PASSWORD,
    });
    expect(mkAdmin.status).toBe(403);
    const promote = await call(t, "PATCH", `/api/users/${u.Viewer!.id}`, {
      roleId: co.roleId.Admin,
    });
    expect(promote.status).toBe(403);
    // and can't change the Viewer at all: the Viewer's role can do things this role can't
    const ok2 = await call(t, "PATCH", `/api/users/${u.Viewer!.id}`, { roleId: good.data.id });
    expect(ok2.status).toBe(403);
    // but may hand out a role it fully covers
    const mkSub = await call(t, "POST", "/api/users", {
      firstName: "s",
      lastName: "b",
      email: email("subok"),
      roleId: good.data.id,
      password: PASSWORD,
    });
    expect(ok(mkSub.status)).toBe(true);
  });

  test("Owner system role cannot be edited or deleted", async () => {
    const patch = await call(co.owner.token, "PATCH", `/api/roles/${co.roleId.Owner}`, {
      name: "Boss",
      permissions: ["dashboard.view"],
    });
    expect(BLOCKED).toContain(patch.status);
    const del = await call(co.owner.token, "DELETE", `/api/roles/${co.roleId.Owner}`);
    expect(BLOCKED).toContain(del.status);
    const me = await call(co.owner.token, "GET", "/api/auth/me");
    expect(me.status).toBe(200);
  });

  test("DELETE role in use -> 409; unused custom role deletes", async () => {
    expect((await call(co.owner.token, "DELETE", `/api/roles/${co.roleId.Viewer}`)).status).toBe(
      409,
    );
    const r = await call(co.owner.token, "POST", "/api/roles", {
      name: `Tmp ${run}`,
      permissions: ["products.view"],
    });
    expect(ok(r.status)).toBe(true);
    expect(ok((await call(co.owner.token, "DELETE", `/api/roles/${r.data.id}`)).status)).toBe(true);
  });

  test("GET /api/roles lists userCount and permissions", async () => {
    const res = await call(co.owner.token, "GET", "/api/roles");
    const viewer = list(res.data).find((r) => r.name === "Viewer");
    expect(viewer.userCount).toBeGreaterThanOrEqual(1);
    expect(viewer.isSystem).toBeDefined();
    expect([...viewer.permissions].sort()).toEqual(
      [...STARTER_ROLES.find((r) => r.name === "Viewer")!.permissions].sort(),
    );
  });
});

describe("changes apply immediately", () => {
  test("removing customers.view from a role 403s the same token", async () => {
    const role = await call(co.owner.token, "POST", "/api/roles", {
      name: `Clerk ${run}`,
      permissions: ["customers.view", "products.view"],
    });
    expect(ok(role.status)).toBe(true);
    const e = email("clerk");
    const created = await call(co.owner.token, "POST", "/api/users", {
      firstName: "C",
      lastName: "L",
      email: e,
      roleId: role.data.id,
      password: PASSWORD,
    });
    expect(ok(created.status)).toBe(true);
    const t = await tokenFor(e);
    expect((await call(t, "GET", "/api/sales/customers")).status).toBe(200);
    const upd = await call(co.owner.token, "PATCH", `/api/roles/${role.data.id}`, {
      permissions: ["products.view"],
    });
    expect(ok(upd.status)).toBe(true);
    expect((await call(t, "GET", "/api/sales/customers")).status).toBe(403);
    expect((await call(t, "GET", "/api/products")).status).toBe(200);
  });

  test("changing a user's role applies on the next request", async () => {
    const x = await mkUser(co, "Viewer", "promote");
    expect((await call(x.token, "POST", "/api/sales/customers", { name: `P ${run}` })).status).toBe(
      403,
    );
    expect(
      ok(
        (await call(co.owner.token, "PATCH", `/api/users/${x.id}`, { roleId: co.roleId.Manager }))
          .status,
      ),
    ).toBe(true);
    expect(
      ok((await call(x.token, "POST", "/api/sales/customers", { name: `P2 ${run}` })).status),
    ).toBe(true);
  });
});

describe("deactivated users", () => {
  test("existing token -> 401, login fails; reactivation restores", async () => {
    const x = await mkUser(co, "Manager", "gone");
    expect((await call(x.token, "GET", "/api/auth/me")).status).toBe(200);
    expect(
      ok((await call(co.owner.token, "PATCH", `/api/users/${x.id}`, { isActive: false })).status),
    ).toBe(true);
    expect((await call(x.token, "GET", "/api/auth/me")).status).toBe(401);
    expect((await call(x.token, "GET", "/api/products")).status).toBe(401);
    await expect(login({ identifier: x.email, password: PASSWORD })).rejects.toBeDefined();
    expect(
      ok((await call(co.owner.token, "PATCH", `/api/users/${x.id}`, { isActive: true })).status),
    ).toBe(true);
    expect((await call(x.token, "GET", "/api/auth/me")).status).toBe(200);
  });
});

describe("users list", () => {
  test("search, role and status filters", async () => {
    const all = list((await call(co.owner.token, "GET", "/api/users")).data);
    expect(all.length).toBeGreaterThanOrEqual(5);
    const viewers = list(
      (await call(co.owner.token, "GET", `/api/users?roleId=${co.roleId.Viewer}`)).data,
    );
    expect(viewers.length).toBeGreaterThanOrEqual(1);
    expect(viewers.every((x) => (x.roleId ?? x.role?.id) === co.roleId.Viewer)).toBe(true);
    const s = list(
      (
        await call(
          co.owner.token,
          "GET",
          `/api/users?search=${encodeURIComponent(u.Viewer!.email)}`,
        )
      ).data,
    );
    expect(s.map((x) => x.id)).toContain(u.Viewer!.id);
    const inactive = list((await call(co.owner.token, "GET", "/api/users?status=inactive")).data);
    expect(inactive.every((x) => x.isActive === false)).toBe(true);
  });

  test("duplicate email -> 409", async () => {
    const res = await call(co.owner.token, "POST", "/api/users", {
      firstName: "d",
      lastName: "d",
      email: u.Viewer!.email,
      roleId: co.roleId.Viewer,
      password: PASSWORD,
    });
    expect(res.status).toBe(409);
  });
});

describe("cross-company isolation", () => {
  let admin2: { id: string; token: string };
  beforeAll(async () => {
    admin2 = await mkUser(co2, "Admin", "c2admin");
  });

  test("company 2 Admin cannot see company 1 users or roles", async () => {
    const users = list((await call(admin2.token, "GET", "/api/users")).data).map((x) => x.id);
    expect(users).toContain(admin2.id);
    expect(users).not.toContain(co.owner.id);
    expect(users).not.toContain(u.Viewer!.id);
    const roleIds = list((await call(admin2.token, "GET", "/api/roles")).data).map((x) => x.id);
    for (const id of Object.values(co.roleId)) expect(roleIds).not.toContain(id);
    for (const id of Object.values(co2.roleId)) expect(roleIds).toContain(id);
  });

  test("GET / PATCH / reset-password on a company 1 user -> 404", async () => {
    const id = u.Viewer!.id;
    expect((await call(admin2.token, "GET", `/api/users/${id}`)).status).toBe(404);
    expect(
      (await call(admin2.token, "PATCH", `/api/users/${id}`, { firstName: "Hax" })).status,
    ).toBe(404);
    expect(
      (await call(admin2.token, "PATCH", `/api/users/${id}`, { isActive: false })).status,
    ).toBe(404);
    expect(
      (
        await call(admin2.token, "POST", `/api/users/${id}/reset-password`, {
          password: "Hacked1234!x",
        })
      ).status,
    ).toBe(404);
    // untouched
    expect((await call(u.Viewer!.token, "GET", "/api/auth/me")).status).toBe(200);
    expect(
      (await login({ identifier: u.Viewer!.email, password: PASSWORD })).accessToken,
    ).toBeTruthy();
  });

  test("company 2 cannot edit or delete company 1 roles", async () => {
    expect(
      (
        await call(admin2.token, "PATCH", `/api/roles/${co.roleId.Viewer}`, {
          permissions: ["products.view"],
        })
      ).status,
    ).toBe(404);
    expect((await call(admin2.token, "DELETE", `/api/roles/${co.roleId.Viewer}`)).status).toBe(404);
  });

  test("assigning a roleId from another company -> 400/404", async () => {
    const create = await call(admin2.token, "POST", "/api/users", {
      firstName: "x",
      lastName: "y",
      email: email("xc"),
      roleId: co.roleId.Viewer,
      password: PASSWORD,
    });
    expect([400, 404]).toContain(create.status);
    const own = await mkUser(co2, "Viewer", "c2v");
    const patch = await call(co2.owner.token, "PATCH", `/api/users/${own.id}`, {
      roleId: co.roleId.Manager,
    });
    expect([400, 404]).toContain(patch.status);
  });

  test("owner of company 1 cannot be reached from company 2 even with Owner role id of company 1", async () => {
    const res = await call(co2.owner.token, "PATCH", `/api/users/${co.owner.id}`, {
      roleId: co2.roleId.Viewer,
    });
    expect(res.status).toBe(404);
  });
});

describe("review fixes", () => {
  test("users.manage alone cannot reset, deactivate or demote a more powerful user", async () => {
    const hr = await call(co.owner.token, "POST", "/api/roles", {
      name: `HR ${run}`,
      permissions: ["users.view", "users.manage"],
    });
    expect(ok(hr.status)).toBe(true);
    const e = email("hr");
    expect(
      ok(
        (
          await call(co.owner.token, "POST", "/api/users", {
            firstName: "H",
            lastName: "R",
            email: e,
            roleId: hr.data.id,
            password: PASSWORD,
          })
        ).status,
      ),
    ).toBe(true);
    const t = await tokenFor(e);
    const admin = await mkUser(co, "Admin", "Admin2");

    expect(
      (await call(t, "POST", `/api/users/${admin.id}/reset-password`, { password: "Takeover123!" }))
        .status,
    ).toBe(403);
    expect((await call(t, "PATCH", `/api/users/${admin.id}`, { isActive: false })).status).toBe(
      403,
    );
    expect(
      (await call(t, "PATCH", `/api/users/${admin.id}`, { roleId: co.roleId.Viewer })).status,
    ).toBe(403);
    // the Admin is untouched and can still log in
    expect(await tokenFor(admin.email)).toBeTruthy();

    // but can manage a user whose role is within theirs
    const sub = await call(co.owner.token, "POST", "/api/roles", {
      name: `HRsub ${run}`,
      permissions: ["users.view"],
    });
    const e2 = email("hrsub");
    const target = await call(co.owner.token, "POST", "/api/users", {
      firstName: "S",
      lastName: "B",
      email: e2,
      roleId: sub.data.id,
      password: PASSWORD,
    });
    expect(
      ok(
        (
          await call(t, "POST", `/api/users/${target.data.id}/reset-password`, {
            password: "NewPass123!",
          })
        ).status,
      ),
    ).toBe(true);
  });

  test("roles.manage alone cannot rewrite or delete a role that can do more", async () => {
    const rm = await call(co.owner.token, "POST", "/api/roles", {
      name: `RoleMgr ${run}`,
      permissions: ["roles.view", "roles.manage"],
    });
    const e = email("rolemgr");
    await call(co.owner.token, "POST", "/api/users", {
      firstName: "R",
      lastName: "M",
      email: e,
      roleId: rm.data.id,
      password: PASSWORD,
    });
    const t = await tokenFor(e);
    expect(
      (await call(t, "PATCH", `/api/roles/${co.roleId.Admin}`, { permissions: ["roles.view"] }))
        .status,
    ).toBe(403);
    expect(
      (await call(t, "PATCH", `/api/roles/${co.roleId.Admin}`, { name: "Renamed" })).status,
    ).toBe(403);
    const spare = await call(co.owner.token, "POST", "/api/roles", {
      name: `Spare ${run}`,
      permissions: ["products.view", "products.delete"],
    });
    expect((await call(t, "DELETE", `/api/roles/${spare.data.id}`)).status).toBe(403);
  });

  test("a password reset signs out the user's existing sessions", async () => {
    const v = await mkUser(co, "Viewer", "ResetMe");
    expect((await call(v.token, "GET", "/api/auth/me")).status).toBe(200);
    await Bun.sleep(1100); // tokens carry whole-second issue times
    expect(
      ok(
        (
          await call(co.owner.token, "POST", `/api/users/${v.id}/reset-password`, {
            password: "Fresh1234!x",
          })
        ).status,
      ),
    ).toBe(true);
    expect((await call(v.token, "GET", "/api/auth/me")).status).toBe(401);
    await Bun.sleep(1100);
    const fresh = await tokenFor(v.email, "Fresh1234!x");
    expect((await call(fresh, "GET", "/api/auth/me")).status).toBe(200);
  });

  test("webhook signing secret is hidden from settings.view-only roles", async () => {
    const ev = WEBHOOK_EVENTS[0]!.id;
    const wh = await call(co.owner.token, "POST", "/api/webhooks", {
      name: "Sig",
      url: "https://example.com/hook",
      events: [ev],
      method: "POST",
      enableSignature: true,
      secretKey: "s3cret-value",
    });
    expect(ok(wh.status)).toBe(true);
    expect((await call(co.owner.token, "GET", `/api/webhooks/${wh.data.id}`)).data.secretKey).toBe(
      "s3cret-value",
    );
    const mgr = await call(u.Manager!.token, "GET", `/api/webhooks/${wh.data.id}`);
    expect(mgr.status).toBe(200);
    expect(mgr.data.secretKey).toBe("");
  });
});
