import { z } from "zod";
import { ITEM_CATEGORIES } from "@wareflow/db";
import { listQuerySchema } from "@/types/common";

export const productIdParamSchema = z.object({
  id: z.string().uuid("Invalid product id"),
});

const emptyToNull = (v: unknown) => (v === "" || v === undefined || v === null ? null : v);
const emptyToUndef = (v: unknown) => (v === "" || v === undefined || v === null ? undefined : v);

const boolFromString = z.preprocess((v) => {
  if (typeof v === "boolean") return v;
  if (v === "true" || v === "yes" || v === "1") return true;
  if (v === "false" || v === "no" || v === "0") return false;
  return v;
}, z.boolean());

// Integer that defaults to 0 when omitted (stock fields arrive as multipart strings).
const intDefault0 = z.preprocess(
  (v) => (v === "" || v === undefined || v === null ? 0 : v),
  z.coerce.number().int().min(0),
);
// Money that defaults to 0 when omitted.
const moneyDefault0 = z.preprocess(
  (v) => (v === "" || v === undefined || v === null ? 0 : v),
  z.coerce.number().min(0),
);
// Optional positive number, null when omitted (dimensions).
const optionalNumber = z.preprocess(emptyToNull, z.coerce.number().min(0).nullable().optional());
// Conversion factor: defaults to 1 when omitted, must be > 0.
const factorDefault1 = z.preprocess(
  (v) => (v === "" || v === undefined || v === null ? 1 : v),
  z.coerce.number().positive(),
);

export const createProductSchema = z.object({
  name: z.string().trim().min(1, "Product name is required").max(150),
  sku: z.string().trim().min(1, "SKU is required").max(60),
  barcode: z.preprocess(emptyToNull, z.string().trim().max(100).nullable().optional()),
  imageUrl: z.preprocess(emptyToNull, z.string().trim().nullable().optional()),
  description: z.preprocess(emptyToNull, z.string().trim().max(1000).nullable().optional()),
  notes: z.preprocess(emptyToNull, z.string().trim().max(2000).nullable().optional()),
  isActive: boolFromString.optional(),

  unitId: z.string().uuid("Unit is required"),
  productTypeId: z.preprocess(emptyToNull, z.string().uuid().nullable().optional()),
  itemCategory: z.preprocess(emptyToNull, z.enum(ITEM_CATEGORIES).nullable().optional()),
  specificationTemplateId: z.preprocess(emptyToNull, z.string().uuid().nullable().optional()),
  purchaseConversionFactor: factorDefault1,
  salesConversionFactor: factorDefault1,

  trackInventory: boolFromString.optional(),
  warehouseId: z.preprocess(emptyToNull, z.string().uuid().nullable().optional()),
  openingStock: intDefault0,
  reorderLevel: intDefault0,
  minStock: intDefault0,
  maxStock: intDefault0,

  costPrice: moneyDefault0,
  sellingPrice: moneyDefault0,
  mrp: moneyDefault0,
  taxRate: moneyDefault0,
  taxIncluded: boolFromString.optional(),

  defaultSupplier: z.preprocess(emptyToNull, z.string().uuid().nullable().optional()),
  supplierSku: z.preprocess(emptyToNull, z.string().trim().max(100).nullable().optional()),
  purchasePrice: moneyDefault0,

  weight: optionalNumber,
  length: optionalNumber,
  width: optionalNumber,
  height: optionalNumber,

  purchaseUnitId: z.preprocess(emptyToNull, z.string().uuid().nullable().optional()),
  salesUnitId: z.preprocess(emptyToNull, z.string().uuid().nullable().optional()),
  manufacturingUnitId: z.preprocess(emptyToNull, z.string().uuid().nullable().optional()),
  safetyStock: intDefault0,
  openingStockValue: moneyDefault0,
  averageCost: moneyDefault0,
  standardCost: moneyDefault0,
  hsnCode: z.preprocess(emptyToNull, z.string().trim().max(20).nullable().optional()),
  gstPercentage: moneyDefault0,
  taxCategory: z.preprocess(emptyToNull, z.string().trim().max(100).nullable().optional()),
});

export const updateProductSchema = createProductSchema.partial().extend({
  unitId: z.preprocess(emptyToUndef, z.string().uuid().optional()),
  productTypeId: z.preprocess(emptyToUndef, z.string().uuid().optional()),
});

export const listProductsQuerySchema = listQuerySchema.extend({
  status: z.enum(["active", "inactive"]).optional(),
  warehouseId: z.string().uuid().optional(),
  productTypeId: z.string().uuid().optional(),
  // Filter by one or more item modules. Accepts a CSV, e.g. "raw_material,consumable"
  // (used by the PO product-picker). A single value filters one module list page.
  itemCategory: z
    .string()
    .optional()
    .transform((s) =>
      s
        ? s
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean)
        : undefined,
    )
    .pipe(z.array(z.enum(ITEM_CATEGORIES)).optional()),
});

export type ProductIdParam = z.infer<typeof productIdParamSchema>;
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;
