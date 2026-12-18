import { orgId } from "./organizations";
import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  numeric,
  timestamp,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { products } from "./products";
import { suppliers } from "./suppliers";
import { units } from "./units";

export const productSuppliers = pgTable("product_suppliers", {
  id: uuid("id").primaryKey().defaultRandom(),
  organizationId: orgId(),
  productId: uuid("product_id")
    .notNull()
    .references((): AnyPgColumn => products.id, { onDelete: "cascade" }),
  supplierId: uuid("supplier_id")
    .notNull()
    .references((): AnyPgColumn => suppliers.id),
  productCode: text("product_code"),
  purchaseUnitId: uuid("purchase_unit_id").references((): AnyPgColumn => units.id),
  leadTimeDays: integer("lead_time_days").notNull().default(0),
  moq: numeric("moq", { precision: 12, scale: 3 }).notNull().default("0"),
  isPreferred: boolean("is_preferred").notNull().default(false),
  defaultPrice: numeric("default_price", { precision: 12, scale: 2 }).notNull().default("0"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type ProductSupplier = typeof productSuppliers.$inferSelect;
export type NewProductSupplier = typeof productSuppliers.$inferInsert;
