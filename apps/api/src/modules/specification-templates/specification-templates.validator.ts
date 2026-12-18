import { z } from "zod";
import { ITEM_CATEGORIES } from "@wareflow/db";
import { listQuerySchema } from "@/types/common";

export const specificationTemplateIdParamSchema = z.object({
  id: z.string().uuid("Invalid specification template id"),
});

export const SPEC_FIELD_DATA_TYPES = [
  "text",
  "number",
  "decimal",
  "dropdown",
  "boolean",
  "date",
] as const;

/** Field data types that may carry a unit category (number/decimal). */
export const UNIT_ELIGIBLE_DATA_TYPES: readonly (typeof SPEC_FIELD_DATA_TYPES)[number][] = [
  "number",
  "decimal",
];

export const specificationFieldSchema = z
  .object({
    fieldName: z
      .string()
      .trim()
      .min(1, "Field name is required")
      .max(100, "Keep it under 100 characters"),
    dataType: z.enum(SPEC_FIELD_DATA_TYPES),
    required: z.boolean().optional(),
    placeholder: z.string().trim().max(200, "Keep it under 200 characters").nullable().optional(),
    defaultValue: z.string().trim().max(200, "Keep it under 200 characters").nullable().optional(),
    dropdownOptions: z.array(z.string().trim().min(1)).optional(),
    sortOrder: z.number().int().min(0).optional(),
    // Unit integration + numeric bounds (numeric fields only). IDs only — never names.
    unitCategoryId: z.string().uuid().nullable().optional(),
    defaultUnitId: z.string().uuid().nullable().optional(),
    allowUnitChange: z.boolean().optional(),
    minValue: z.number().nullable().optional(),
    maxValue: z.number().nullable().optional(),
  })
  .superRefine((field, ctx) => {
    if (
      field.dataType === "dropdown" &&
      (!field.dropdownOptions || field.dropdownOptions.length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Dropdown fields need at least one option",
        path: ["dropdownOptions"],
      });
    }
    const isUnitEligible = UNIT_ELIGIBLE_DATA_TYPES.includes(field.dataType);
    if (!isUnitEligible && field.unitCategoryId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Only number fields can have a unit category",
        path: ["unitCategoryId"],
      });
    }
    if (!isUnitEligible && (field.minValue != null || field.maxValue != null)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Only number fields can have min/max values",
        path: ["minValue"],
      });
    }
    if (field.defaultUnitId && !field.unitCategoryId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "A default unit requires a unit category",
        path: ["defaultUnitId"],
      });
    }
    if (field.minValue != null && field.maxValue != null && field.maxValue < field.minValue) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Max value must be greater than or equal to min value",
        path: ["maxValue"],
      });
    }
  });

// Base object schema (no dropdown refinement, dataType as a plain string) so the bulk
// import endpoint accepts possibly-invalid rows and reports them as failures instead of
// rejecting the whole request at the validation layer.
export const importSpecificationFieldsSchema = z.object({
  fields: z
    .array(
      z.object({
        fieldName: z.string().trim().max(100, "Keep it under 100 characters"),
        dataType: z.string().trim(),
        required: z.boolean().optional(),
        placeholder: z
          .string()
          .trim()
          .max(200, "Keep it under 200 characters")
          .nullable()
          .optional(),
        defaultValue: z
          .string()
          .trim()
          .max(200, "Keep it under 200 characters")
          .nullable()
          .optional(),
        dropdownOptions: z.array(z.string().trim().min(1)).optional(),
        sortOrder: z.number().int().min(0).optional(),
        // Resolved client-side from the file's unit names, validated again server-side.
        unitCategoryId: z.string().uuid().nullable().optional(),
        defaultUnitId: z.string().uuid().nullable().optional(),
        allowUnitChange: z.boolean().optional(),
        minValue: z.number().nullable().optional(),
        maxValue: z.number().nullable().optional(),
      }),
    )
    .default([]),
});

export const createSpecificationTemplateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Template name is required")
    .max(150, "Keep it under 150 characters"),
  description: z.string().trim().max(500, "Keep it under 500 characters").nullable().optional(),
  isActive: z.boolean().optional(),
  itemCategory: z.enum(ITEM_CATEGORIES).nullable().optional(),
  fields: z.array(specificationFieldSchema).default([]),
});

export const updateSpecificationTemplateSchema = createSpecificationTemplateSchema.partial();

export const listSpecificationTemplatesQuerySchema = listQuerySchema.extend({
  status: z.enum(["active", "inactive"]).optional(),
  itemCategory: z.enum(ITEM_CATEGORIES).optional(),
});

export type SpecificationTemplateIdParam = z.infer<typeof specificationTemplateIdParamSchema>;
export type SpecificationFieldInput = z.infer<typeof specificationFieldSchema>;
export type ImportSpecificationFieldsInput = z.infer<typeof importSpecificationFieldsSchema>;
export type CreateSpecificationTemplateInput = z.infer<typeof createSpecificationTemplateSchema>;
export type UpdateSpecificationTemplateInput = z.infer<typeof updateSpecificationTemplateSchema>;
export type ListSpecificationTemplatesQuery = z.infer<typeof listSpecificationTemplatesQuerySchema>;
