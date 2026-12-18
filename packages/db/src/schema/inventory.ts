import { orgId } from "./organizations";
import { sql } from "drizzle-orm";
import { pgTable, uuid, integer, timestamp, unique, check, foreignKey } from "drizzle-orm/pg-core";
import { products } from "./products";
import { warehouses } from "./warehouses";

export const inventory = pgTable(
  "inventory",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: orgId(),
    productId: uuid("product_id").notNull(),
    warehouseId: uuid("warehouse_id").notNull(),
    quantity: integer("quantity").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    // Last line of defence against overselling: concurrent deliveries/scans fail instead of racing below zero.
    quantityNonNegative: check("inventory_quantity_non_negative", sql`${table.quantity} >= 0`),
    productWarehouseUnique: unique("inventory_org_product_id_warehouse_id_unique").on(
      table.organizationId,
      table.productId,
      table.warehouseId,
    ),
    productIdOrgFk: foreignKey({
      name: "inventory_product_id_org_fk",
      columns: [table.organizationId, table.productId],
      foreignColumns: [products.organizationId, products.id],
    }).onDelete("cascade"),
    warehouseIdOrgFk: foreignKey({
      name: "inventory_warehouse_id_org_fk",
      columns: [table.organizationId, table.warehouseId],
      foreignColumns: [warehouses.organizationId, warehouses.id],
    }),
  }),
);

export type Inventory = typeof inventory.$inferSelect;
export type NewInventory = typeof inventory.$inferInsert;
