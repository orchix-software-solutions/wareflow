import { orgId } from "./organizations";
import { pgTable, uuid, text, boolean, timestamp, unique } from "drizzle-orm/pg-core";

export const customers = pgTable(
  "customers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: orgId(),
    name: text("name").notNull(),
    code: text("code"),
    company: text("company"),
    email: text("email"),
    phone: text("phone"),
    billingAddress: text("billing_address"),
    billingCity: text("billing_city"),
    billingState: text("billing_state"),
    billingCountry: text("billing_country"),
    billingPostalCode: text("billing_postal_code"),
    shippingAddress: text("shipping_address"),
    shippingCity: text("shipping_city"),
    shippingState: text("shipping_state"),
    shippingCountry: text("shipping_country"),
    shippingPostalCode: text("shipping_postal_code"),
    taxId: text("tax_id"),
    notes: text("notes"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    orgIdUnique: unique("customers_org_id_unique").on(table.organizationId, table.id),
  }),
);

export type Customer = typeof customers.$inferSelect;
export type NewCustomer = typeof customers.$inferInsert;
