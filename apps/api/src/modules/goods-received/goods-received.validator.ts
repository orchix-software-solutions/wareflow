import { z } from "zod";

export const GR_STATUSES = ["draft", "confirmed"] as const;

const qcFieldSchema = z.object({
  fieldName: z.string(),
  expected: z.string(),
  actual: z.string(),
  matched: z.boolean(),
  acknowledged: z.boolean(),
});

const grItemSchema = z.object({
  purchaseOrderItemId: z.string().uuid(),
  productId: z.string().uuid(),
  quantityReceived: z.number().int().min(1),
  notes: z.string().max(500).optional().nullable(),
  qcData: z.array(qcFieldSchema).optional().nullable(),
});

export const createGoodsReceiptSchema = z.object({
  purchaseOrderId: z.string().uuid(),
  warehouseId: z.string().uuid(),
  receivedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  notes: z.string().max(1000).optional().nullable(),
  items: z.array(grItemSchema).min(1, "At least one item is required"),
});

export const updateGoodsReceiptSchema = z.object({
  receivedDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  notes: z.string().max(1000).optional().nullable(),
  items: z.array(grItemSchema).min(1).optional(),
});

export const confirmGoodsReceiptSchema = z.object({
  overrideQcFlags: z.boolean().optional(),
});

export const listGoodsReceiptsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  search: z.string().optional(),
  purchaseOrderId: z.string().uuid().optional(),
  warehouseId: z.string().uuid().optional(),
  status: z.enum(GR_STATUSES).optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  sortby: z.enum(["grnumber", "receiveddate", "updatedat"]).default("updatedat"),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateGoodsReceiptPayload = z.infer<typeof createGoodsReceiptSchema>;
export type UpdateGoodsReceiptPayload = z.infer<typeof updateGoodsReceiptSchema>;
export type ConfirmGoodsReceiptPayload = z.infer<typeof confirmGoodsReceiptSchema>;
export type ListGoodsReceiptsParams = z.infer<typeof listGoodsReceiptsSchema>;
