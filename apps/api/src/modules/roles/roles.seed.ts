import { db, roles, rolePermissions } from "@wareflow/db";
import { STARTER_ROLES } from "@wareflow/shared";

/**
 * Gives the current tenant the starter roles (Admin, Manager, Warehouse staff, Viewer) with their
 * permissions. Skips any role name the company already has. Must run inside withOrg/withNewOrg.
 */
export async function seedStarterRoles(): Promise<void> {
  const existing = new Set((await db.select({ name: roles.name }).from(roles)).map((r) => r.name));
  for (const starter of STARTER_ROLES) {
    if (existing.has(starter.name)) continue;
    const [role] = await db
      .insert(roles)
      .values({ name: starter.name, description: starter.description, isSystem: false })
      .returning({ id: roles.id });
    await db
      .insert(rolePermissions)
      .values(starter.permissions.map((permission) => ({ roleId: role!.id, permission })));
  }
}
