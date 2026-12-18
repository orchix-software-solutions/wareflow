import { orgId } from "./organizations";
import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  numeric,
  jsonb,
  timestamp,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { unitCategories } from "./unit-categories";
import { units } from "./units";
import type { ItemCategory } from "./products";

/** Supported field data types. Validated in the service/validator, stored as free text. */
export type SpecificationFieldDataType =
  "text" | "number" | "decimal" | "dropdown" | "boolean" | "date";

export const specificationTemplates = pgTable("specification_templates", {
  id: uuid("id").primaryKey().defaultRandom(),
  organizationId: orgId(),
  name: text("name").notNull(),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  // Tags the template to an item module so the create wizard can filter templates
  // to the current module (e.g. Raw Material). Null = applies to any module.
  itemCategory: text("item_category").$type<ItemCategory>(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const specificationTemplateFields = pgTable("specification_template_fields", {
  id: uuid("id").primaryKey().defaultRandom(),
  organizationId: orgId(),
  templateId: uuid("template_id")
    .notNull()
    .references((): AnyPgColumn => specificationTemplates.id, { onDelete: "cascade" }),
  fieldName: text("field_name").notNull(),
  dataType: text("data_type").notNull().$type<SpecificationFieldDataType>(),
  required: boolean("required").notNull().default(false),
  placeholder: text("placeholder"),
  defaultValue: text("default_value"),
  dropdownOptions: jsonb("dropdown_options").$type<string[]>(),
  sortOrder: integer("sort_order").notNull().default(0),

  // Unit integration + numeric bounds — only meaningful for numeric
  // (number/decimal) fields. Stores unit IDs, never names. Nullable for
  // backward compatibility.
  unitCategoryId: uuid("unit_category_id").references((): AnyPgColumn => unitCategories.id),
  defaultUnitId: uuid("default_unit_id").references((): AnyPgColumn => units.id),
  allowUnitChange: boolean("allow_unit_change").notNull().default(true),
  minValue: numeric("min_value", { precision: 18, scale: 6 }),
  maxValue: numeric("max_value", { precision: 18, scale: 6 }),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const specificationTemplatesRelations = relations(specificationTemplates, ({ many }) => ({
  fields: many(specificationTemplateFields),
}));

export const specificationTemplateFieldsRelations = relations(
  specificationTemplateFields,
  ({ one }) => ({
    template: one(specificationTemplates, {
      fields: [specificationTemplateFields.templateId],
      references: [specificationTemplates.id],
    }),
  }),
);

export type SpecificationTemplate = typeof specificationTemplates.$inferSelect;
export type NewSpecificationTemplate = typeof specificationTemplates.$inferInsert;
export type SpecificationTemplateField = typeof specificationTemplateFields.$inferSelect;
export type NewSpecificationTemplateField = typeof specificationTemplateFields.$inferInsert;
