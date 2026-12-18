import { eq } from "drizzle-orm";
import { db, roles, type NewRole } from "@wareflow/db";

export async function findRoleByName(name: string) {
  return db.query.roles.findFirst({ where: eq(roles.name, name) });
}

export async function findRoleById(id: string) {
  return db.query.roles.findFirst({ where: eq(roles.id, id) });
}

export async function createRole(data: NewRole) {
  const [role] = await db.insert(roles).values(data).returning();
  return role;
}

// --- RBAC admin additions ---
import { and, asc, inArray, ne, sql } from "drizzle-orm";
import { currentOrgId, rolePermissions, users } from "@wareflow/db";

export async function listAllRoles() {
  return db.select().from(roles).orderBy(asc(roles.name));
}

/** role id -> permission strings (explicit rows only; Owner has none stored). */
export async function permissionsByRole(roleIds: string[]): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();
  if (!roleIds.length) return map;
  const rows = await db
    .select({ roleId: rolePermissions.roleId, permission: rolePermissions.permission })
    .from(rolePermissions)
    .where(inArray(rolePermissions.roleId, roleIds));
  for (const r of rows) map.set(r.roleId, [...(map.get(r.roleId) ?? []), r.permission]);
  return map;
}

/** role id -> number of users in the current company. */
export async function userCountsByRole(): Promise<Map<string, number>> {
  const rows = await db
    .select({ roleId: users.role, count: sql<number>`count(*)::int` })
    .from(users)
    .where(eq(users.organizationId, currentOrgId()!))
    .groupBy(users.role);
  return new Map(rows.map((r) => [r.roleId, r.count]));
}

export async function findRoleNameConflict(name: string, excludeId?: string) {
  const where = excludeId
    ? and(sql`lower(${roles.name}) = lower(${name})`, ne(roles.id, excludeId))
    : sql`lower(${roles.name}) = lower(${name})`;
  const [row] = await db.select({ id: roles.id }).from(roles).where(where).limit(1);
  return row;
}

export async function updateRoleRecord(
  id: string,
  data: { name?: string; description?: string | null },
) {
  const [role] = await db
    .update(roles)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(roles.id, id))
    .returning();
  return role;
}

export async function replaceRolePermissions(roleId: string, permissions: string[]) {
  await db.delete(rolePermissions).where(eq(rolePermissions.roleId, roleId));
  if (permissions.length) {
    await db
      .insert(rolePermissions)
      .values(permissions.map((permission) => ({ roleId, permission })));
  }
}

export async function deleteRoleRecord(id: string) {
  await db.delete(roles).where(eq(roles.id, id));
}

export async function countUsersWithRole(roleId: string): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(users)
    .where(and(eq(users.role, roleId), eq(users.organizationId, currentOrgId()!)));
  return row?.count ?? 0;
}
