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
import { customers } from "./customers";
import { warehouses } from "./warehouses";
import { users } from "./users";

export const salesOrders = pgTable(
  "sales_orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: orgId(),
    soNumber: text("so_number").notNull(),
    customerId: uuid("customer_id").notNull(),
    warehouseId: uuid("warehouse_id").notNull(),
    salesPerson: text("sales_person"),
    status: text("status").notNull().default("draft"),
    orderDate: timestamp("order_date", { withTimezone: true }).notNull(),
    expectedDeliveryDate: timestamp("expected_delivery_date", { withTimezone: true }),
    customerReference: text("customer_reference"),
    internalReference: text("internal_reference"),
    notes: text("notes"),
    termsAndConditions: text("terms_and_conditions"),
    subtotal: numeric("subtotal", { precision: 12, scale: 2 }).notNull().default("0"),
    discountAmount: numeric("discount_amount", { precision: 12, scale: 2 }).notNull().default("0"),
    taxAmount: numeric("tax_amount", { precision: 12, scale: 2 }).notNull().default("0"),
    total: numeric("total", { precision: 12, scale: 2 }).notNull().default("0"),
    createdBy: uuid("created_by").references((): AnyPgColumn => users.id),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    orgIdUnique: unique("sales_orders_org_id_unique").on(table.organizationId, table.id),
    soNumberUnique: unique("sales_orders_org_so_number_unique").on(
      table.organizationId,
      table.soNumber,
    ),
    customerIdOrgFk: foreignKey({
      name: "sales_orders_customer_id_org_fk",
      columns: [table.organizationId, table.customerId],
      foreignColumns: [customers.organizationId, customers.id],
    }),
    warehouseIdOrgFk: foreignKey({
      name: "sales_orders_warehouse_id_org_fk",
      columns: [table.organizationId, table.warehouseId],
      foreignColumns: [warehouses.organizationId, warehouses.id],
    }),
  }),
);

export type SalesOrder = typeof salesOrders.$inferSelect;
export type NewSalesOrder = typeof salesOrders.$inferInsert;
