import { drizzle } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import postgres from "postgres";
import { AsyncLocalStorage } from "node:async_hooks";
import * as schema from "./schema";

function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL environment variable is not set");
  }
  return url;
}

export const queryClient = postgres(process.env.DATABASE_URL ?? "", {
  max: 20,
  onnotice: () => {},
});

const baseDb = drizzle(queryClient, { schema });

interface TenantStore {
  tx: typeof baseDb;
  orgId: string;
}
const tenantStore = new AsyncLocalStorage<TenantStore>();

/**
 * The shared db handle. Inside `withOrg` it forwards to that tenant's transaction (so RLS applies
 * and nested `db.transaction()` becomes a savepoint); elsewhere it is the plain pooled client.
 */
export const db: typeof baseDb = new Proxy(baseDb, {
  get(_target, prop) {
    const target = tenantStore.getStore()?.tx ?? baseDb;
    const value = Reflect.get(target, prop, target);
    return typeof value === "function" ? value.bind(target) : value;
  },
});

/** Org id of the active `withOrg` context, if any. */
export function currentOrgId(): string | undefined {
  return tenantStore.getStore()?.orgId;
}

/** Runs `fn` with no inherited tenant context (for work that outlives the request transaction). */
export function outsideOrg<T>(fn: () => T): T {
  return tenantStore.exit(fn);
}

/**
 * Runs `fn` in a transaction with `app.org_id` set (transaction-local, so pooled connections never
 * leak a tenant). Re-entering with the same org reuses the open transaction.
 */
export async function withOrg<T>(orgId: string, fn: () => Promise<T>): Promise<T> {
  if (tenantStore.getStore()?.orgId === orgId) return fn();
  return baseDb.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.org_id', ${orgId}, true)`);
    return tenantStore.run({ tx: tx as unknown as typeof baseDb, orgId }, fn);
  });
}

export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    await baseDb.execute(sql`SELECT 1`);
    return true;
  } catch {
    return false;
  }
}

export async function connectDatabase(): Promise<void> {
  getDatabaseUrl();
  const connected = await checkDatabaseConnection();
  if (!connected) {
    throw new Error("Failed to establish database connection");
  }
  console.log("Database connection established");
}

export async function disconnectDatabase(): Promise<void> {
  await queryClient.end();
  console.log("Database connection closed");
}

/**
 * Like `withOrg`, but for creating the organization itself: `create` runs first in the same
 * transaction (no tenant yet), then the tenant is set to the new org's id and `fn` runs inside it.
 * All of it commits or rolls back together.
 */
export async function withNewOrg<O extends { id: string }, T>(
  create: () => Promise<O>,
  fn: (org: O) => Promise<T>,
): Promise<T> {
  return baseDb.transaction(async (tx) => {
    const txDb = tx as unknown as typeof baseDb;
    const org = await tenantStore.run({ tx: txDb, orgId: "" }, create);
    await tx.execute(sql`select set_config('app.org_id', ${org.id}, true)`);
    return tenantStore.run({ tx: txDb, orgId: org.id }, () => fn(org));
  });
}
