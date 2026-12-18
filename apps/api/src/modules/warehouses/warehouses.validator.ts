import { z } from "zod";
import { listQuerySchema } from "@/types/common";

export const warehouseIdParamSchema = z.object({
  id: z.string().uuid("Invalid warehouse id"),
});

export const createWarehouseSchema = z.object({
  name: z.string().trim().min(1, "Warehouse name is required").max(200),
  contactPerson: z.string().trim().max(200).nullable().optional(),
  email: z.preprocess(
    (v) => (v === "" ? null : v),
    z.string().email("Enter a valid email address").nullable().optional(),
  ),
  phone: z.string().trim().max(50).nullable().optional(),
  addressLine1: z.string().trim().max(255).nullable().optional(),
  addressLine2: z.string().trim().max(255).nullable().optional(),
  city: z.string().trim().max(100).nullable().optional(),
  state: z.string().trim().max(100).nullable().optional(),
  country: z.string().trim().max(100).nullable().optional(),
  postalCode: z.string().trim().max(20).nullable().optional(),
  isActive: z.boolean().optional(),
});

export const updateWarehouseSchema = createWarehouseSchema.partial();

export const listWarehousesQuerySchema = listQuerySchema.extend({
  status: z.enum(["active", "inactive"]).optional(),
});

export type WarehouseIdParam = z.infer<typeof warehouseIdParamSchema>;
export type CreateWarehouseInput = z.infer<typeof createWarehouseSchema>;
export type UpdateWarehouseInput = z.infer<typeof updateWarehouseSchema>;
export type ListWarehousesQuery = z.infer<typeof listWarehousesQuerySchema>;
