import { orgId } from "./organizations";
import { pgTable, uuid, text, integer, numeric, timestamp, foreignKey } from "drizzle-orm/pg-core";
import { salesOrders } from "./sales-orders";
import { products } from "./products";

export const salesOrderItems = pgTable(
  "sales_order_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: orgId(),
    salesOrderId: uuid("sales_order_id").notNull(),
    productId: uuid("product_id").notNull(),
    description: text("description"),
    unit: text("unit").notNull(),
    quantityOrdered: integer("quantity_ordered").notNull(),
    quantityDelivered: integer("quantity_delivered").notNull().default(0),
    unitPrice: numeric("unit_price", { precision: 12, scale: 2 }).notNull().default("0"),
    discountAmount: numeric("discount_amount", { precision: 12, scale: 2 }).notNull().default("0"),
    taxRate: numeric("tax_rate", { precision: 5, scale: 2 }).notNull().default("0"),
    lineTotal: numeric("line_total", { precision: 12, scale: 2 }).notNull().default("0"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    salesOrderIdOrgFk: foreignKey({
      name: "sales_order_items_sales_order_id_org_fk",
      columns: [table.organizationId, table.salesOrderId],
      foreignColumns: [salesOrders.organizationId, salesOrders.id],
    }).onDelete("cascade"),
    productIdOrgFk: foreignKey({
      name: "sales_order_items_product_id_org_fk",
      columns: [table.organizationId, table.productId],
      foreignColumns: [products.organizationId, products.id],
    }),
  }),
);

export type SalesOrderItem = typeof salesOrderItems.$inferSelect;
export type NewSalesOrderItem = typeof salesOrderItems.$inferInsert;
