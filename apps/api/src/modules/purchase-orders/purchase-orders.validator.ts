import { z } from "zod";
import { listQuerySchema } from "@/types/common";

/**
 * Matches the frontend's existing PurchaseOrderStatus union
 * (apps/web/src/types/purchase-order.ts) exactly, including "received" for
 * the fully-received terminal state, so stage 4 (frontend wiring) doesn't
 * need to touch status display logic.
 */
export const PO_STATUSES = [
  "draft",
  "sent",
  "partially_received",
  "received",
  "cancelled",
] as const;
export type PurchaseOrderStatus = (typeof PO_STATUSES)[number];

export const purchaseOrderIdParamSchema = z.object({
  id: z.string().uuid("Invalid purchase order id"),
});

const purchaseOrderItemSchema = z.object({
  productId: z.string().uuid("Product is required"),
  description: z.string().trim().max(500).nullable().optional(),
  quantityOrdered: z.coerce.number().int().min(1, "Quantity must be at least 1"),
  unitCost: z.coerce.number().min(0),
  discountAmount: z.coerce.number().min(0).default(0),
  taxRate: z.coerce.number().min(0).max(100).default(0),
});

export const createPurchaseOrderSchema = z.object({
  supplierId: z.string().uuid("Supplier is required"),
  warehouseId: z.string().uuid("Warehouse is required"),
  orderDate: z.coerce.date(),
  expectedDate: z.preprocess(
    (v) => (v === "" || v === undefined ? null : v),
    z.coerce.date().nullable().optional(),
  ),
  notes: z.string().trim().max(2000).nullable().optional(),
  shippingAmount: z.coerce.number().min(0).default(0),
  items: z.array(purchaseOrderItemSchema).min(1, "At least one line item is required"),
});

export const updatePurchaseOrderSchema = z.object({
  supplierId: z.string().uuid().optional(),
  warehouseId: z.string().uuid().optional(),
  orderDate: z.coerce.date().optional(),
  expectedDate: z.preprocess(
    (v) => (v === "" || v === undefined ? undefined : v),
    z.coerce.date().nullable().optional(),
  ),
  notes: z.string().trim().max(2000).nullable().optional(),
  shippingAmount: z.coerce.number().min(0).optional(),
  status: z.enum(PO_STATUSES).optional(),
  // Full replace when present; omit to leave existing line items untouched.
  items: z.array(purchaseOrderItemSchema).min(1, "At least one line item is required").optional(),
});

export const sendPurchaseOrderEmailSchema = z.object({
  to: z.string().trim().email("Invalid email address").optional(),
  subject: z.string().trim().max(200).optional(),
  message: z.string().trim().max(5000).optional(),
});

export const sendPurchaseOrderWhatsAppSchema = z.object({
  to: z
    .string()
    .trim()
    .regex(/^\+?[0-9][0-9\s-]{6,19}$/, "Invalid phone number")
    .optional(),
  message: z.string().trim().max(2000).optional(),
});

export const listPurchaseOrdersQuerySchema = listQuerySchema.extend({
  status: z.enum(PO_STATUSES).optional(),
  supplierId: z.string().uuid().optional(),
  warehouseId: z.string().uuid().optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
});

export type PurchaseOrderIdParam = z.infer<typeof purchaseOrderIdParamSchema>;
export type PurchaseOrderItemInput = z.infer<typeof purchaseOrderItemSchema>;
export type CreatePurchaseOrderInput = z.infer<typeof createPurchaseOrderSchema>;
export type UpdatePurchaseOrderInput = z.infer<typeof updatePurchaseOrderSchema>;
export type ListPurchaseOrdersQuery = z.infer<typeof listPurchaseOrdersQuerySchema>;
export type SendPurchaseOrderEmailInput = z.infer<typeof sendPurchaseOrderEmailSchema>;
export type SendPurchaseOrderWhatsAppInput = z.infer<typeof sendPurchaseOrderWhatsAppSchema>;
