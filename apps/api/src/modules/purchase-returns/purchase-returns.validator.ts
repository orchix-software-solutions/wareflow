import { z } from "zod";
import { listQuerySchema } from "@/types/common";

export const PURCHASE_RETURN_STATUSES = ["draft", "completed", "cancelled"] as const;
export type PurchaseReturnStatus = (typeof PURCHASE_RETURN_STATUSES)[number];

export const purchaseReturnIdParamSchema = z.object({
  id: z.string().uuid("Invalid purchase return id"),
});

const purchaseReturnItemSchema = z.object({
  productId: z.string().uuid("Product is required"),
  purchaseOrderItemId: z.string().uuid().optional(),
  goodsReceiptItemId: z.string().uuid().optional(),
  unit: z.string().trim().min(1, "Unit is required"),
  returnQuantity: z.coerce.number().int().positive("Return quantity must be greater than zero"),
  unitCost: z.coerce.number().min(0),
});

// Emptiness is checked in the service (BadRequestError with a specific message),
// not here — a bare `.min(1)` would surface as a generic ValidationError instead.
const purchaseReturnBaseSchema = z.object({
  supplierId: z.string().uuid("Supplier is required"),
  warehouseId: z.string().uuid("Warehouse is required"),
  purchaseOrderId: z.string().uuid().nullable().optional(),
  goodsReceiptId: z.string().uuid().nullable().optional(),
  // Stored as a plain date column (mirrors goods_receipts.receivedDate), not a timestamp.
  returnDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  reason: z.string().trim().max(500).nullable().optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
  items: z.array(purchaseReturnItemSchema),
});

export const createPurchaseReturnSchema = purchaseReturnBaseSchema;
// PUT is a full replace of header + items, so it takes the same shape as create.
export const updatePurchaseReturnSchema = purchaseReturnBaseSchema;

export const listPurchaseReturnsQuerySchema = listQuerySchema.extend({
  status: z.enum(PURCHASE_RETURN_STATUSES).optional(),
  supplierId: z.string().uuid().optional(),
  warehouseId: z.string().uuid().optional(),
  dateFrom: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  dateTo: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export type PurchaseReturnIdParam = z.infer<typeof purchaseReturnIdParamSchema>;
export type PurchaseReturnItemInput = z.infer<typeof purchaseReturnItemSchema>;
export type CreatePurchaseReturnInput = z.infer<typeof createPurchaseReturnSchema>;
export type UpdatePurchaseReturnInput = z.infer<typeof updatePurchaseReturnSchema>;
export type ListPurchaseReturnsQuery = z.infer<typeof listPurchaseReturnsQuerySchema>;
