import { orgId } from "./organizations";
import {
  pgTable,
  uuid,
  text,
  timestamp,
  date,
  pgEnum,
  type AnyPgColumn,
  foreignKey,
  unique,
} from "drizzle-orm/pg-core";
import { purchaseOrders } from "./purchase-orders";
import { warehouses } from "./warehouses";
import { users } from "./users";

export const goodsReceiptStatusEnum = pgEnum("goods_receipt_status", ["draft", "confirmed"]);

export const goodsReceipts = pgTable(
  "goods_receipts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: orgId(),
    grNumber: text("gr_number").notNull(),
    purchaseOrderId: uuid("purchase_order_id").notNull(),
    warehouseId: uuid("warehouse_id").notNull(),
    receivedDate: date("received_date").notNull(),
    notes: text("notes"),
    status: goodsReceiptStatusEnum("status").notNull().default("draft"),
    createdBy: uuid("created_by").references((): AnyPgColumn => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    orgIdUnique: unique("goods_receipts_org_id_unique").on(table.organizationId, table.id),
    grNumberUnique: unique("goods_receipts_org_gr_number_unique").on(
      table.organizationId,
      table.grNumber,
    ),
    purchaseOrderIdOrgFk: foreignKey({
      name: "goods_receipts_purchase_order_id_org_fk",
      columns: [table.organizationId, table.purchaseOrderId],
      foreignColumns: [purchaseOrders.organizationId, purchaseOrders.id],
    }),
    warehouseIdOrgFk: foreignKey({
      name: "goods_receipts_warehouse_id_org_fk",
      columns: [table.organizationId, table.warehouseId],
      foreignColumns: [warehouses.organizationId, warehouses.id],
    }),
  }),
);

export type GoodsReceipt = typeof goodsReceipts.$inferSelect;
export type NewGoodsReceipt = typeof goodsReceipts.$inferInsert;
