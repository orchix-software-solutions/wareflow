import { orgId } from "./organizations";
import { pgTable, uuid, text, timestamp, primaryKey } from "drizzle-orm/pg-core";

/** Permissions granted to a role. Owner is implicit (all) and has no rows. */
export const rolePermissions = pgTable(
  "role_permissions",
  {
    organizationId: orgId(),
    roleId: uuid("role_id").notNull(),
    permission: text("permission").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.roleId, t.permission] }) }),
);

export type RolePermission = typeof rolePermissions.$inferSelect;
