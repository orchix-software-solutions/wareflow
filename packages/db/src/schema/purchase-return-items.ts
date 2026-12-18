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
import { purchaseReturns } from "./purchase-returns";
import { products } from "./products";
import { purchaseOrderItems } from "./purchase-order-items";
import { goodsReceiptItems } from "./goods-receipt-items";

export const purchaseReturnItems = pgTable("purchase_return_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  organizationId: orgId(),
  purchaseReturnId: uuid("purchase_return_id")
    .notNull()
    .references((): AnyPgColumn => purchaseReturns.id, { onDelete: "cascade" }),
  productId: uuid("product_id")
    .notNull()
    .references((): AnyPgColumn => products.id),
  // Null when the return is fully manual (no PO/GR linkage for this line).
  purchaseOrderItemId: uuid("purchase_order_item_id").references(
    (): AnyPgColumn => purchaseOrderItems.id,
  ),
  goodsReceiptItemId: uuid("goods_receipt_item_id").references(
    (): AnyPgColumn => goodsReceiptItems.id,
  ),

  unit: text("unit").notNull(),
  // Snapshot of quantity received at creation time, for display only — the live
  // remaining-returnable check is always recomputed from purchase_return_items +
  // goods_receipt_items, never trusted from this column.
  quantityReceived: integer("quantity_received").notNull(),
  returnQuantity: integer("return_quantity").notNull(),

  unitCost: numeric("unit_cost", { precision: 12, scale: 2 }).notNull().default("0"),
  lineTotal: numeric("line_total", { precision: 12, scale: 2 }).notNull().default("0"),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type PurchaseReturnItem = typeof purchaseReturnItems.$inferSelect;
export type NewPurchaseReturnItem = typeof purchaseReturnItems.$inferInsert;
