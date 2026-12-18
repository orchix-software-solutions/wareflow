import { z } from "zod";
import { listQuerySchema } from "@/types/common";

export const unitCategoryIdParamSchema = z.object({
  id: z.string().uuid("Invalid unit category id"),
});

export const createUnitCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Unit category name is required")
    .max(100, "Keep it under 100 characters"),
  description: z.string().trim().max(500, "Keep it under 500 characters").nullable().optional(),
  isActive: z.boolean().optional(),
});

export const updateUnitCategorySchema = createUnitCategorySchema.partial();

export const listUnitCategoriesQuerySchema = listQuerySchema.extend({
  status: z.enum(["active", "inactive"]).optional(),
});

export type UnitCategoryIdParam = z.infer<typeof unitCategoryIdParamSchema>;
export type CreateUnitCategoryInput = z.infer<typeof createUnitCategorySchema>;
export type UpdateUnitCategoryInput = z.infer<typeof updateUnitCategorySchema>;
export type ListUnitCategoriesQuery = z.infer<typeof listUnitCategoriesQuerySchema>;
