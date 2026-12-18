import { orgId } from "./organizations";
import {
  pgTable,
  uuid,
  text,
  numeric,
  timestamp,
  date,
  pgEnum,
  type AnyPgColumn,
  unique,
} from "drizzle-orm/pg-core";
import { customers } from "./customers";
import { users } from "./users";

export const quotationStatusEnum = pgEnum("quotation_status", [
  "draft",
  "sent",
  "accepted",
  "rejected",
  "expired",
  "cancelled",
]);

export const quotations = pgTable(
  "quotations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: orgId(),
    quotationNumber: text("quotation_number").notNull(),
    customerId: uuid("customer_id")
      .notNull()
      .references((): AnyPgColumn => customers.id),
    salesPersonId: uuid("sales_person_id").references((): AnyPgColumn => users.id),
    status: quotationStatusEnum("status").notNull().default("draft"),
    issueDate: date("issue_date").notNull(),
    expiryDate: date("expiry_date"),
    reference: text("reference"),
    notes: text("notes"),
    termsAndConditions: text("terms_and_conditions"),
    subtotal: numeric("subtotal", { precision: 14, scale: 2 }).notNull().default("0"),
    discountAmount: numeric("discount_amount", { precision: 14, scale: 2 }).notNull().default("0"),
    taxAmount: numeric("tax_amount", { precision: 14, scale: 2 }).notNull().default("0"),
    total: numeric("total", { precision: 14, scale: 2 }).notNull().default("0"),
    createdBy: uuid("created_by").references((): AnyPgColumn => users.id),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    quotationNumberUnique: unique("quotations_org_quotation_number_unique").on(
      table.organizationId,
      table.quotationNumber,
    ),
  }),
);

export type Quotation = typeof quotations.$inferSelect;
export type NewQuotation = typeof quotations.$inferInsert;
