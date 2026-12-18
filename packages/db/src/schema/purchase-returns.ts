import { orgId } from "./organizations";
import {
  pgTable,
  uuid,
  text,
  numeric,
  date,
  timestamp,
  type AnyPgColumn,
  unique,
} from "drizzle-orm/pg-core";
import { suppliers } from "./suppliers";
import { warehouses } from "./warehouses";
import { purchaseOrders } from "./purchase-orders";
import { goodsReceipts } from "./goods-receipts";
import { users } from "./users";

/**
 * Status workflow: draft -> completed, draft -> cancelled, completed -> cancelled.
 * Enforced in purchase-returns.service.ts (mirrors purchase_orders' convention of a
 * free-text status column with the workflow guarded in the service layer, not the DB).
 */
export const purchaseReturns = pgTable(
  "purchase_returns",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: orgId(),
    returnNumber: text("return_number").notNull(),

    supplierId: uuid("supplier_id")
      .notNull()
      .references((): AnyPgColumn => suppliers.id),
    warehouseId: uuid("warehouse_id")
      .notNull()
      .references((): AnyPgColumn => warehouses.id),
    purchaseOrderId: uuid("purchase_order_id").references((): AnyPgColumn => purchaseOrders.id),
    goodsReceiptId: uuid("goods_receipt_id").references((): AnyPgColumn => goodsReceipts.id),

    returnDate: date("return_date").notNull(),
    status: text("status").notNull().default("draft"),
    reason: text("reason"),
    notes: text("notes"),
    attachmentUrl: text("attachment_url"),

    subtotal: numeric("subtotal", { precision: 12, scale: 2 }).notNull().default("0"),
    total: numeric("total", { precision: 12, scale: 2 }).notNull().default("0"),

    createdBy: uuid("created_by").references((): AnyPgColumn => users.id),

    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    returnNumberUnique: unique("purchase_returns_org_return_number_unique").on(
      table.organizationId,
      table.returnNumber,
    ),
  }),
);

export type PurchaseReturn = typeof purchaseReturns.$inferSelect;
export type NewPurchaseReturn = typeof purchaseReturns.$inferInsert;
