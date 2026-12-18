import { z } from "zod";
import { listQuerySchema } from "@/types/common";

export const unitIdParamSchema = z.object({
  id: z.string().uuid("Invalid unit id"),
});

const baseUnitFields = {
  name: z.string().trim().min(1, "Unit name is required").max(100, "Keep it under 100 characters"),
  shortCode: z
    .string()
    .trim()
    .min(1, "Short code is required")
    .max(20, "Keep it under 20 characters"),
  description: z.string().trim().max(500, "Keep it under 500 characters").nullable().optional(),
  isDefault: z.boolean().optional(),
  isActive: z.boolean().optional(),
  categoryId: z.string().uuid("Category is required"),
  supportsConversion: z.boolean().optional(),
  isBaseUnit: z.boolean().optional(),
  baseUnitId: z.string().uuid().nullable().optional(),
  conversionFactor: z.number().positive("Conversion factor must be greater than zero").optional(),
};

function validateConversionShape(
  values: { supportsConversion?: boolean; isBaseUnit?: boolean; baseUnitId?: string | null },
  ctx: z.RefinementCtx,
) {
  if (!values.supportsConversion) return;

  if (values.isBaseUnit) {
    if (values.baseUnitId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "A base unit cannot reference another base unit",
        path: ["baseUnitId"],
      });
    }
    return;
  }

  if (!values.baseUnitId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Base unit is required for a non-base unit that supports conversion",
      path: ["baseUnitId"],
    });
  }
}

export const createUnitSchema = z.object(baseUnitFields).superRefine(validateConversionShape);

export const updateUnitSchema = z
  .object({ ...baseUnitFields, categoryId: baseUnitFields.categoryId.optional() })
  .partial()
  .superRefine(validateConversionShape);

export const listUnitsQuerySchema = listQuerySchema.extend({
  status: z.enum(["active", "inactive"]).optional(),
  categoryId: z.string().uuid().optional(),
});

export const convertUnitSchema = z.object({
  quantity: z.number(),
  fromUnitId: z.string().uuid("From unit is required"),
  toUnitId: z.string().uuid("To unit is required"),
});

export type UnitIdParam = z.infer<typeof unitIdParamSchema>;
export type CreateUnitInput = z.infer<typeof createUnitSchema>;
export type UpdateUnitInput = z.infer<typeof updateUnitSchema>;
export type ListUnitsQuery = z.infer<typeof listUnitsQuerySchema>;
export type ConvertUnitInput = z.infer<typeof convertUnitSchema>;
