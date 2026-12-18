import { z } from "zod";
import { listQuerySchema } from "@/types/common";

export const stockOverviewQuerySchema = listQuerySchema.extend({
  warehouseId: z.string().uuid().optional(),
  stockStatus: z.enum(["in_stock", "low_stock", "out_of_stock"]).optional(),
  productStatus: z.enum(["active", "inactive"]).optional(),
});

export const productIdParamSchema = z.object({
  productId: z.string().uuid("Invalid product id"),
});

export type StockOverviewQuery = z.infer<typeof stockOverviewQuerySchema>;
export type ProductIdParam = z.infer<typeof productIdParamSchema>;

export const scanCodeParamSchema = z.object({
  code: z.string().trim().min(1).max(100),
});

export const scanAdjustSchema = z.object({
  productId: z.string().uuid(),
  warehouseId: z.string().uuid(),
  quantity: z
    .number()
    .int()
    .refine((n) => n !== 0, "Quantity cannot be zero"),
  note: z.string().trim().max(500).optional(),
});

export type ScanCodeParam = z.infer<typeof scanCodeParamSchema>;
export type ScanAdjustBody = z.infer<typeof scanAdjustSchema>;
