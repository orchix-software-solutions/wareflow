import { orgId } from "./organizations";
import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  numeric,
  timestamp,
  jsonb,
  type AnyPgColumn,
  unique,
} from "drizzle-orm/pg-core";
import { units } from "./units";
import { productTypes } from "./product-types";
import { warehouses } from "./warehouses";
import { suppliers } from "./suppliers";
import { specificationTemplates } from "./specification-templates";

/**
 * Item modules. Stable discriminator for the four product modules (Raw Materials,
 * Semi-Finished Goods, Finished Goods, Consumables). Drives the ID prefix sequence,
 * the create wizard's field/step config, and product-picker filtering (PO = raw
 * material + consumable, SO = finished good). Nullable: legacy/generic products have none.
 */
export const ITEM_CATEGORIES = [
  "raw_material",
  "semi_finished_good",
  "finished_good",
  "consumable",
] as const;
export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: orgId(),
    code: text("code"),
    name: text("name").notNull(),
    sku: text("sku").notNull(),
    barcode: text("barcode"),
    imageUrl: text("image_url"),
    description: text("description"),
    isActive: boolean("is_active").notNull().default(true),

    unitId: uuid("unit_id")
      .notNull()
      .references((): AnyPgColumn => units.id),
    productTypeId: uuid("product_type_id").references((): AnyPgColumn => productTypes.id),

    trackInventory: boolean("track_inventory").notNull().default(true),
    warehouseId: uuid("warehouse_id").references((): AnyPgColumn => warehouses.id),
    openingStock: integer("opening_stock").notNull().default(0),
    reorderLevel: integer("reorder_level").notNull().default(0),
    minStock: integer("min_stock").notNull().default(0),
    maxStock: integer("max_stock").notNull().default(0),

    costPrice: numeric("cost_price", { precision: 12, scale: 2 }).notNull().default("0"),
    sellingPrice: numeric("selling_price", { precision: 12, scale: 2 }).notNull().default("0"),
    mrp: numeric("mrp", { precision: 12, scale: 2 }).notNull().default("0"),
    taxRate: numeric("tax_rate", { precision: 5, scale: 2 }).notNull().default("0"),
    taxIncluded: boolean("tax_included").notNull().default(false),

    defaultSupplierId: uuid("default_supplier_id").references((): AnyPgColumn => suppliers.id),
    supplierSku: text("supplier_sku"),
    purchasePrice: numeric("purchase_price", { precision: 12, scale: 2 }).notNull().default("0"),

    weight: numeric("weight", { precision: 12, scale: 3 }),
    length: numeric("length", { precision: 12, scale: 3 }),
    width: numeric("width", { precision: 12, scale: 3 }),
    height: numeric("height", { precision: 12, scale: 3 }),

    purchaseUnitId: uuid("purchase_unit_id").references((): AnyPgColumn => units.id),
    salesUnitId: uuid("sales_unit_id").references((): AnyPgColumn => units.id),
    manufacturingUnitId: uuid("manufacturing_unit_id").references((): AnyPgColumn => units.id),
    safetyStock: integer("safety_stock").notNull().default(0),
    openingStockValue: numeric("opening_stock_value", { precision: 12, scale: 2 })
      .notNull()
      .default("0"),
    averageCost: numeric("average_cost", { precision: 12, scale: 2 }).notNull().default("0"),
    standardCost: numeric("standard_cost", { precision: 12, scale: 2 }).notNull().default("0"),
    hsnCode: text("hsn_code"),
    gstPercentage: numeric("gst_percentage", { precision: 5, scale: 2 }).notNull().default("0"),
    taxCategory: text("tax_category"),
    specificationsData: jsonb("specifications_data").$type<Record<string, string>>(),
    notes: text("notes"),

    // Item module discriminator + the spec template whose fields populated specificationsData
    // (needed so Goods Received QC knows which template's Min/Max to check against).
    itemCategory: text("item_category").$type<ItemCategory>(),
    specificationTemplateId: uuid("specification_template_id").references(
      (): AnyPgColumn => specificationTemplates.id,
    ),
    // Per-product planning factors: "1 purchase/sales unit = X inventory units".
    // Used only as a PO/SO planning default; actual received/shipped qty is authoritative.
    purchaseConversionFactor: numeric("purchase_conversion_factor", { precision: 18, scale: 6 })
      .notNull()
      .default("1"),
    salesConversionFactor: numeric("sales_conversion_factor", { precision: 18, scale: 6 })
      .notNull()
      .default("1"),

    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    orgIdUnique: unique("products_org_id_unique").on(table.organizationId, table.id),
  }),
);

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
