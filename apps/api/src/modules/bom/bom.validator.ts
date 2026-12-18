import { z } from "zod";
import { listQuerySchema } from "@/types/common";

export const bomIdParamSchema = z.object({
  id: z.string().uuid("Invalid BOM id"),
});

const bomComponentSchema = z.object({
  rawMaterialProductId: z.string().uuid("Raw material is required"),
  quantity: z.coerce.number().positive("Quantity must be greater than zero"),
  unitId: z.string().uuid("Unit is required"),
  wastePercentage: z.coerce.number().min(0).max(100).nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
  sortOrder: z.coerce.number().int().min(0).optional().default(0),
});

export const createBomSchema = z.object({
  finishedGoodProductId: z.string().uuid("Finished Good is required"),
  version: z.string().trim().min(1, "Version is required").max(50).default("1"),
  description: z.string().trim().max(2000).nullable().optional(),
  status: z.enum(["active", "inactive", "draft"]).default("active"),
  components: z.array(bomComponentSchema).min(1, "BOM must have at least one component"),
});

export const updateBomSchema = createBomSchema.partial().extend({
  components: z.array(bomComponentSchema).min(1).optional(),
});

export const listBomsQuerySchema = listQuerySchema.extend({
  status: z.enum(["active", "inactive", "draft"]).optional(),
  finishedGoodProductId: z.string().uuid().optional(),
});

export type BomIdParam = z.infer<typeof bomIdParamSchema>;
export type BomComponentInput = z.infer<typeof bomComponentSchema>;
export type CreateBomInput = z.infer<typeof createBomSchema>;
export type UpdateBomInput = z.infer<typeof updateBomSchema>;
export type ListBomsQuery = z.infer<typeof listBomsQuerySchema>;
