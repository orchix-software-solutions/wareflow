import { orgId } from "./organizations";
import {
  pgTable,
  uuid,
  text,
  boolean,
  numeric,
  timestamp,
  index,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { unitCategories } from "./unit-categories";
import { users } from "./users";

export const units = pgTable(
  "units",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: orgId(),
    name: text("name").notNull(),
    code: text("code"),
    shortCode: text("short_code").notNull(),
    description: text("description"),
    isDefault: boolean("is_default").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),

    categoryId: uuid("category_id").references((): AnyPgColumn => unitCategories.id),
    supportsConversion: boolean("supports_conversion").notNull().default(false),
    isBaseUnit: boolean("is_base_unit").notNull().default(false),
    baseUnitId: uuid("base_unit_id").references((): AnyPgColumn => units.id),
    conversionFactor: numeric("conversion_factor", { precision: 18, scale: 6 })
      .notNull()
      .default("1"),

    createdBy: uuid("created_by").references((): AnyPgColumn => users.id),

    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    categoryIdx: index("units_category_id_idx").on(table.categoryId),
    baseUnitIdx: index("units_base_unit_id_idx").on(table.baseUnitId),
    isActiveIdx: index("units_is_active_idx").on(table.isActive),
  }),
);

export type Unit = typeof units.$inferSelect;
export type NewUnit = typeof units.$inferInsert;
