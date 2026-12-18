import { orgId } from "./organizations";
import { pgTable, uuid, text, boolean, timestamp } from "drizzle-orm/pg-core";

export const unitCategories = pgTable("unit_categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  organizationId: orgId(),
  code: text("code"),
  name: text("name").notNull(),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type UnitCategory = typeof unitCategories.$inferSelect;
export type NewUnitCategory = typeof unitCategories.$inferInsert;
