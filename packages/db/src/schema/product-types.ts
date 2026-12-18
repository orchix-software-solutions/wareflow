import { orgId } from "./organizations";
import { pgTable, uuid, text, boolean, jsonb, timestamp } from "drizzle-orm/pg-core";

/**
 * Behavior configuration that drives which fields/steps the Add Product wizard
 * shows when this product type is selected — instead of hardcoding logic per
 * type name. Nullable on the row for backward compatibility (null → defaults).
 */
export interface ProductTypeFieldConfig {
  units: { inventory: boolean; purchase: boolean; sales: boolean };
  pricing: { purchaseCost: boolean; sellingPrice: boolean; standardCost: boolean };
  showSupplierSection: boolean;
  requiresSpecificationTemplate: boolean;
  allowedSpecificationTemplateIds: string[];
  trackInventory: boolean;
}

export const productTypes = pgTable("product_types", {
  id: uuid("id").primaryKey().defaultRandom(),
  organizationId: orgId(),
  name: text("name").notNull(),
  code: text("code"),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  fieldConfig: jsonb("field_config").$type<ProductTypeFieldConfig>(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type ProductType = typeof productTypes.$inferSelect;
export type NewProductType = typeof productTypes.$inferInsert;
