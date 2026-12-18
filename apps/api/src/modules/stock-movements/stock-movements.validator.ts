import { z } from "zod";
import { listQuerySchema } from "@/types/common";

export const movementTypeValues = [
  "opening_stock",
  "purchase_receipt",
  "purchase_return",
  "sale",
  "sales_return",
  "stock_adjustment",
  "stock_transfer_in",
  "stock_transfer_out",
] as const;

export const stockMovementsQuerySchema = listQuerySchema.extend({
  warehouseId: z.string().uuid().optional(),
  productId: z.string().uuid().optional(),
  type: z.enum(movementTypeValues).optional(),
  userId: z.string().uuid().optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
});

export const movementIdParamSchema = z.object({
  id: z.string().uuid("Invalid movement id"),
});

export type StockMovementsQuery = z.infer<typeof stockMovementsQuerySchema>;
export type MovementIdParam = z.infer<typeof movementIdParamSchema>;
