import { z } from "zod";
import { listQuerySchema } from "@/types/common";

export const SO_STATUSES = [
  "draft",
  "confirmed",
  "partially_delivered",
  "delivered",
  "cancelled",
] as const;
export type SalesOrderStatus = (typeof SO_STATUSES)[number];

export const salesOrderIdParamSchema = z.object({ id: z.string().uuid("Invalid sales order id") });

const salesOrderItemSchema = z.object({
  productId: z.string().uuid("Product is required"),
  description: z.string().trim().max(500).nullable().optional(),
  quantityOrdered: z.coerce.number().int().min(1, "Quantity must be at least 1"),
  unitPrice: z.coerce.number().min(0),
  discountAmount: z.coerce.number().min(0).default(0),
  taxRate: z.coerce.number().min(0).max(100).default(0),
});

export const createSalesOrderSchema = z.object({
  customerId: z.string().uuid("Customer is required"),
  warehouseId: z.string().uuid("Warehouse is required"),
  salesPerson: z.string().trim().max(200).nullable().optional(),
  orderDate: z.coerce.date(),
  expectedDeliveryDate: z.preprocess(
    (v) => (v === "" || v === undefined ? null : v),
    z.coerce.date().nullable().optional(),
  ),
  customerReference: z.string().trim().max(200).nullable().optional(),
  internalReference: z.string().trim().max(200).nullable().optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
  termsAndConditions: z.string().trim().max(5000).nullable().optional(),
  items: z.array(salesOrderItemSchema).min(1, "At least one line item is required"),
});

export const updateSalesOrderSchema = createSalesOrderSchema.partial();

export const listSalesOrdersQuerySchema = listQuerySchema.extend({
  status: z.enum(SO_STATUSES).optional(),
  customerId: z.string().uuid().optional(),
  warehouseId: z.string().uuid().optional(),
  salesPerson: z.string().optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
});

export const sendSalesOrderEmailSchema = z.object({
  to: z.string().trim().email().optional(),
  subject: z.string().trim().max(200).optional(),
  message: z.string().trim().max(5000).optional(),
});

export const sendSalesOrderWhatsAppSchema = z.object({
  to: z
    .string()
    .trim()
    .regex(/^\+?[0-9][0-9\s-]{6,19}$/, "Invalid phone number")
    .optional(),
  message: z.string().trim().max(2000).optional(),
});

export type SalesOrderIdParam = z.infer<typeof salesOrderIdParamSchema>;
export type SalesOrderItemInput = z.infer<typeof salesOrderItemSchema>;
export type CreateSalesOrderInput = z.infer<typeof createSalesOrderSchema>;
export type UpdateSalesOrderInput = z.infer<typeof updateSalesOrderSchema>;
export type ListSalesOrdersQuery = z.infer<typeof listSalesOrdersQuerySchema>;
export type SendSalesOrderEmailInput = z.infer<typeof sendSalesOrderEmailSchema>;
export type SendSalesOrderWhatsAppInput = z.infer<typeof sendSalesOrderWhatsAppSchema>;

/** Omit `items` to ship everything still outstanding. */
export const deliverSalesOrderSchema = z
  .object({
    items: z
      .array(z.object({ itemId: z.string().uuid(), quantity: z.number().int().positive() }))
      .min(1)
      .optional(),
  })
  .default({});
export type DeliverSalesOrderInput = z.infer<typeof deliverSalesOrderSchema>;
