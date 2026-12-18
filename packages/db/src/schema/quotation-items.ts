import { orgId } from "./organizations";
import {
  pgTable,
  uuid,
  text,
  integer,
  numeric,
  timestamp,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { quotations } from "./quotations";
import { products } from "./products";

export const quotationItems = pgTable("quotation_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  organizationId: orgId(),
  quotationId: uuid("quotation_id")
    .notNull()
    .references((): AnyPgColumn => quotations.id, { onDelete: "cascade" }),
  productId: uuid("product_id")
    .notNull()
    .references((): AnyPgColumn => products.id),
  sku: text("sku").notNull(),
  description: text("description"),
  quantity: integer("quantity").notNull().default(1),
  unit: text("unit").notNull(),
  unitPrice: numeric("unit_price", { precision: 12, scale: 2 }).notNull().default("0"),
  discountAmount: numeric("discount_amount", { precision: 12, scale: 2 }).notNull().default("0"),
  taxRate: numeric("tax_rate", { precision: 5, scale: 2 }).notNull().default("0"),
  lineTotal: numeric("line_total", { precision: 12, scale: 2 }).notNull().default("0"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type QuotationItem = typeof quotationItems.$inferSelect;
export type NewQuotationItem = typeof quotationItems.$inferInsert;
