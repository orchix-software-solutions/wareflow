import { describe, expect, test } from "bun:test";
import { count } from "drizzle-orm";
import {
  companySettings,
  db,
  emailSettings,
  generalSettings,
  idConfigurations,
  productTypes,
  products,
  roles,
  themeSettings,
  unitCategories,
  units,
  withOrg,
} from "@wareflow/db";
import { verifyAccessToken } from "@/infra/jwt";
import { ConflictError } from "@/core";
import { getCurrentUser, login, register } from "./auth.service";

if (!process.env.DATABASE_URL?.endsWith("/wareflow_test")) {
  throw new Error("Refusing to run: DATABASE_URL must point at wareflow_test");
}

const DEFAULT_ORG = "08c88a96-e716-4570-bea6-06a2bee8c9ec";
const log = { info: () => {}, warn: () => {} };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const rows = (orgId: string, table: any) =>
  withOrg(orgId, async () => (await db.select({ n: count() }).from(table))[0]!.n);

describe("register", () => {
  test("creates an isolated, seeded organization", async () => {
    const email = `owner-${crypto.randomUUID()}@acme.test`;
    const result = await register(
      {
        organizationName: "Acme Test",
        firstName: "Ann",
        lastName: "Acme",
        email,
        password: "Passw0rd!x",
      },
      log,
    );
    const orgId = result.user.organization.id;
    const counts = {
      acme: {} as Record<string, number>,
      default: {} as Record<string, number>,
    };
    const tables = {
      products,
      units,
      unitCategories,
      productTypes,
      roles,
      themeSettings,
      companySettings,
      generalSettings,
      emailSettings,
      idConfigurations,
    };
    for (const [name, t] of Object.entries(tables)) {
      counts.acme[name] = await rows(orgId, t);
      counts.default[name] = await rows(DEFAULT_ORG, t);
    }
    console.log(JSON.stringify(counts));

    expect(result.user.organization.name).toBe("Acme Test");
    expect(verifyAccessToken(result.accessToken).orgId).toBe(orgId);
    expect(orgId).not.toBe(DEFAULT_ORG);
    expect(counts.acme.products).toBe(0);
    expect(counts.default.products).toBeGreaterThan(0);
    for (const k of [
      "units",
      "unitCategories",
      "productTypes",
      "roles",
      "themeSettings",
      "companySettings",
      "generalSettings",
      "emailSettings",
      "idConfigurations",
    ]) {
      expect(counts.acme[k]).toBeGreaterThan(0);
    }
    expect(counts.acme.themeSettings).toBe(1);
    expect(counts.acme.roles).toBe(5); // Owner + 4 starter roles

    const again = await login({ identifier: email, password: "Passw0rd!x" });
    expect(verifyAccessToken(again.accessToken).orgId).toBe(orgId);
    expect(again.user.role?.name).toBe("Owner");
    const me = await withOrg(orgId, () => getCurrentUser(result.user.id));
    expect(me.organization).toEqual({ id: orgId, name: "Acme Test" });

    await expect(
      register(
        {
          organizationName: "Acme Again",
          firstName: "A",
          lastName: "B",
          email,
          password: "Passw0rd!x",
        },
        log,
      ),
    ).rejects.toBeInstanceOf(ConflictError);
  });
});
