import { orgId } from "./organizations";
import {
  pgTable,
  uuid,
  text,
  integer,
  timestamp,
  index,
  type AnyPgColumn,
  foreignKey,
  unique,
} from "drizzle-orm/pg-core";
import { products } from "./products";
import { warehouses } from "./warehouses";
import { users } from "./users";

/**
 * Immutable stock movement ledger — insert only, never update or delete.
 *
 * Every inventory change in the application is recorded here via the centralized
 * inventory-movement service (see apps/api/src/modules/stock-movements). Quantity
 * is signed: positive = stock in, negative = stock out.
 *
 * `type` (movement type) and `referenceType` are stored as free text following the
 * convention used elsewhere in this schema (e.g. purchaseOrders.status). Allowed
 * values are enforced in application code, not as DB constraints:
 *   type:          opening_stock | purchase_receipt | purchase_return | sale |
 *                  sales_return | stock_adjustment | stock_transfer_in | stock_transfer_out
 *   referenceType: product | purchase_order | goods_receipt | purchase_return |
 *                  sales_order | stock_adjustment | stock_transfer
 */
export const stockMovements = pgTable(
  "stock_movements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: orgId(),
    movementNumber: text("movement_number").notNull(),

    productId: uuid("product_id").notNull(),
    warehouseId: uuid("warehouse_id").notNull(),

    type: text("type").notNull(),
    quantity: integer("quantity").notNull(),

    referenceType: text("reference_type").notNull(),
    referenceId: uuid("reference_id"),
    referenceNumber: text("reference_number"),

    note: text("note"),

    createdBy: uuid("created_by").references((): AnyPgColumn => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    productIdx: index("stock_movements_product_idx").on(table.productId),
    warehouseIdx: index("stock_movements_warehouse_idx").on(table.warehouseId),
    createdAtIdx: index("stock_movements_created_at_idx").on(table.createdAt),
    movementNumberUnique: unique("stock_movements_org_movement_number_unique").on(
      table.organizationId,
      table.movementNumber,
    ),
    productIdOrgFk: foreignKey({
      name: "stock_movements_product_id_org_fk",
      columns: [table.organizationId, table.productId],
      foreignColumns: [products.organizationId, products.id],
    }).onDelete("cascade"),
    warehouseIdOrgFk: foreignKey({
      name: "stock_movements_warehouse_id_org_fk",
      columns: [table.organizationId, table.warehouseId],
      foreignColumns: [warehouses.organizationId, warehouses.id],
    }),
  }),
);

export type StockMovement = typeof stockMovements.$inferSelect;
export type NewStockMovement = typeof stockMovements.$inferInsert;
