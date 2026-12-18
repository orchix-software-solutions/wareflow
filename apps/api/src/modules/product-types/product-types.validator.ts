import { z } from "zod";
import { listQuerySchema } from "@/types/common";

export const productTypeIdParamSchema = z.object({
  id: z.string().uuid("Invalid product type id"),
});

export const productTypeFieldConfigSchema = z.object({
  units: z.object({
    inventory: z.boolean(),
    purchase: z.boolean(),
    sales: z.boolean(),
  }),
  pricing: z.object({
    purchaseCost: z.boolean(),
    sellingPrice: z.boolean(),
    standardCost: z.boolean(),
  }),
  showSupplierSection: z.boolean(),
  requiresSpecificationTemplate: z.boolean(),
  allowedSpecificationTemplateIds: z.array(z.string().uuid()),
  trackInventory: z.boolean(),
});

export const createProductTypeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Product type name is required")
    .max(100, "Keep it under 100 characters"),
  description: z.string().trim().max(500, "Keep it under 500 characters").nullable().optional(),
  isActive: z.boolean().optional(),
  fieldConfig: productTypeFieldConfigSchema.nullable().optional(),
});

export const updateProductTypeSchema = createProductTypeSchema.partial();

export const listProductTypesQuerySchema = listQuerySchema.extend({
  status: z.enum(["active", "inactive"]).optional(),
});

export type ProductTypeIdParam = z.infer<typeof productTypeIdParamSchema>;
export type CreateProductTypeInput = z.infer<typeof createProductTypeSchema>;
export type UpdateProductTypeInput = z.infer<typeof updateProductTypeSchema>;
export type ListProductTypesQuery = z.infer<typeof listProductTypesQuerySchema>;
