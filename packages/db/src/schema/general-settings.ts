import { orgId } from "./organizations";
import { pgTable, uuid, text, timestamp } from "drizzle-orm/pg-core";

export const generalSettings = pgTable("general_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  organizationId: orgId(),
  applicationName: text("application_name").notNull().default("WareFlow"),
  defaultLanguage: text("default_language").notNull().default("en"),
  timezone: text("timezone").notNull().default("UTC"),
  dateFormat: text("date_format").notNull().default("DD/MM/YYYY"),
  timeFormat: text("time_format").notNull().default("24"),
  currency: text("currency").notNull().default("USD"),
  currencySymbol: text("currency_symbol").notNull().default("$"),
  currencyPosition: text("currency_position").notNull().default("before"),
  decimalPlaces: text("decimal_places").notNull().default("2"),
  firstDayOfWeek: text("first_day_of_week").notNull().default("sunday"),
  metaTitleTemplate: text("meta_title_template").notNull().default("%PAGE_TITLE% | WareFlow"),
  defaultMetaDescription: text("default_meta_description")
    .notNull()
    .default(
      "WareFlow is an enterprise warehouse and inventory platform for managing products, purchases, sales, and reports.",
    ),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type GeneralSettings = typeof generalSettings.$inferSelect;
export type NewGeneralSettings = typeof generalSettings.$inferInsert;
