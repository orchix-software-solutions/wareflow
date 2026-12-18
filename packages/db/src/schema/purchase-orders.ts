import { orgId } from "./organizations";
import {
  pgTable,
  uuid,
  text,
  numeric,
  timestamp,
  type AnyPgColumn,
  foreignKey,
  unique,
} from "drizzle-orm/pg-core";
import { suppliers } from "./suppliers";
import { warehouses } from "./warehouses";
import { users } from "./users";

/**
 * Status workflow: draft -> sent -> partially_received -> received, and any
 * non-terminal state -> cancelled. Enforced in purchase-orders.service.ts,
 * not as a DB constraint (mirrors the free-text convention used by
 * suppliers.paymentTerms elsewhere in this schema).
 */
export const purchaseOrders = pgTable(
  "purchase_orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: orgId(),
    poNumber: text("po_number").notNull(),

    supplierId: uuid("supplier_id").notNull(),
    warehouseId: uuid("warehouse_id").notNull(),

    status: text("status").notNull().default("draft"),
    orderDate: timestamp("order_date", { withTimezone: true }).notNull(),
    expectedDate: timestamp("expected_date", { withTimezone: true }),
    notes: text("notes"),

    subtotal: numeric("subtotal", { precision: 12, scale: 2 }).notNull().default("0"),
    discountAmount: numeric("discount_amount", { precision: 12, scale: 2 }).notNull().default("0"),
    shippingAmount: numeric("shipping_amount", { precision: 12, scale: 2 }).notNull().default("0"),
    taxAmount: numeric("tax_amount", { precision: 12, scale: 2 }).notNull().default("0"),
    total: numeric("total", { precision: 12, scale: 2 }).notNull().default("0"),

    createdBy: uuid("created_by").references((): AnyPgColumn => users.id),

    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    orgIdUnique: unique("purchase_orders_org_id_unique").on(table.organizationId, table.id),
    poNumberUnique: unique("purchase_orders_org_po_number_unique").on(
      table.organizationId,
      table.poNumber,
    ),
    supplierIdOrgFk: foreignKey({
      name: "purchase_orders_supplier_id_org_fk",
      columns: [table.organizationId, table.supplierId],
      foreignColumns: [suppliers.organizationId, suppliers.id],
    }),
    warehouseIdOrgFk: foreignKey({
      name: "purchase_orders_warehouse_id_org_fk",
      columns: [table.organizationId, table.warehouseId],
      foreignColumns: [warehouses.organizationId, warehouses.id],
    }),
  }),
);

export type PurchaseOrder = typeof purchaseOrders.$inferSelect;
export type NewPurchaseOrder = typeof purchaseOrders.$inferInsert;
