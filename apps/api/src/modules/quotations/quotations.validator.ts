import { z } from "zod";
import { listQuerySchema } from "@/types/common";

export const QUOTATION_STATUSES = [
  "draft",
  "sent",
  "accepted",
  "rejected",
  "expired",
  "cancelled",
] as const;
export type QuotationStatus = (typeof QUOTATION_STATUSES)[number];

export const quotationIdParamSchema = z.object({
  id: z.string().uuid("Invalid quotation id"),
});

const lineItemSchema = z.object({
  productId: z.string().uuid("Product is required"),
  sku: z.string().max(100),
  description: z.string().trim().max(500).nullable().optional(),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1"),
  unit: z.string().max(50),
  unitPrice: z.coerce.number().min(0),
  discountAmount: z.coerce.number().min(0).default(0),
  taxRate: z.coerce.number().min(0).max(100).default(0),
});

export const createQuotationSchema = z.object({
  customerId: z.string().uuid("Customer is required"),
  salesPersonId: z.string().uuid().nullable().optional(),
  issueDate: z.coerce.date(),
  expiryDate: z.preprocess(
    (v) => (v === "" || v === undefined ? null : v),
    z.coerce.date().nullable().optional(),
  ),
  reference: z.string().trim().max(100).nullable().optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
  termsAndConditions: z.string().trim().max(5000).nullable().optional(),
  items: z.array(lineItemSchema).min(1, "At least one product is required"),
});

export const updateQuotationSchema = createQuotationSchema.partial();

export const listQuotationsSchema = listQuerySchema.extend({
  status: z.enum(QUOTATION_STATUSES).optional(),
  customerId: z.string().uuid().optional(),
  salesPersonId: z.string().uuid().optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
});

export const sendQuotationEmailSchema = z.object({
  to: z.string().trim().email("Invalid email address").optional(),
  subject: z.string().trim().max(200).optional(),
  message: z.string().trim().max(2000).optional(),
});

export const sendQuotationWhatsAppSchema = z.object({
  to: z
    .string()
    .trim()
    .regex(/^\+?[0-9][0-9\s-]{6,19}$/, "Invalid phone number")
    .optional(),
  message: z.string().trim().max(2000).optional(),
});

export type QuotationIdParam = z.infer<typeof quotationIdParamSchema>;
export type QuotationItemInput = z.infer<typeof lineItemSchema>;
export type CreateQuotationInput = z.infer<typeof createQuotationSchema>;
export type UpdateQuotationInput = z.infer<typeof updateQuotationSchema>;
export type ListQuotationsQuery = z.infer<typeof listQuotationsSchema>;
export type SendQuotationEmailInput = z.infer<typeof sendQuotationEmailSchema>;
export type SendQuotationWhatsAppInput = z.infer<typeof sendQuotationWhatsAppSchema>;
