import { orgId } from "./organizations";
import {
  pgTable,
  uuid,
  text,
  integer,
  timestamp,
  jsonb,
  type AnyPgColumn,
  foreignKey,
} from "drizzle-orm/pg-core";
import { goodsReceipts } from "./goods-receipts";
import { purchaseOrderItems } from "./purchase-order-items";
import { products } from "./products";

/**
 * One QC measurement captured at goods receipt against a spec field.
 * `expected` is the receiving product's own stored specification value (the exact
 * value this product is defined as — e.g. GSM 180), NOT the template's Min/Max range.
 * `matched` = actual equals expected (numeric equality for numbers, exact for others).
 * `acknowledged` = QC explicitly accepted a non-matching reading.
 */
export type GrItemQc = {
  fieldName: string;
  expected: string;
  actual: string;
  matched: boolean;
  acknowledged: boolean;
};

export const goodsReceiptItems = pgTable(
  "goods_receipt_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: orgId(),
    goodsReceiptId: uuid("goods_receipt_id").notNull(),
    purchaseOrderItemId: uuid("purchase_order_item_id")
      .notNull()
      .references((): AnyPgColumn => purchaseOrderItems.id),
    productId: uuid("product_id").notNull(),
    quantityReceived: integer("quantity_received").notNull(),
    notes: text("notes"),
    qcData: jsonb("qc_data").$type<GrItemQc[]>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    goodsReceiptIdOrgFk: foreignKey({
      name: "goods_receipt_items_goods_receipt_id_org_fk",
      columns: [table.organizationId, table.goodsReceiptId],
      foreignColumns: [goodsReceipts.organizationId, goodsReceipts.id],
    }).onDelete("cascade"),
    productIdOrgFk: foreignKey({
      name: "goods_receipt_items_product_id_org_fk",
      columns: [table.organizationId, table.productId],
      foreignColumns: [products.organizationId, products.id],
    }),
  }),
);

export type GoodsReceiptItem = typeof goodsReceiptItems.$inferSelect;
export type NewGoodsReceiptItem = typeof goodsReceiptItems.$inferInsert;
