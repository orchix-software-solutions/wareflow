import { sql } from "drizzle-orm";
import { pgTable, uuid, text, timestamp } from "drizzle-orm/pg-core";

export const organizations = pgTable("organizations", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * Tenant column for every RLS table. The DEFAULT reads the per-transaction `app.org_id` setting
 * (no missing_ok), so an insert outside a tenant context fails instead of creating an orphan row.
 */
export const orgId = () =>
  uuid("organization_id")
    .notNull()
    .default(sql`current_setting('app.org_id')::uuid`)
    .references(() => organizations.id);

export type Organization = typeof organizations.$inferSelect;
export type NewOrganization = typeof organizations.$inferInsert;
