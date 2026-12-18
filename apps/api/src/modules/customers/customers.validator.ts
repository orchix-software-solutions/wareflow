import { z } from "zod";
import { listQuerySchema } from "@/types/common";

export const customerIdParamSchema = z.object({
  id: z.string().uuid("Invalid customer id"),
});

export const createCustomerSchema = z.object({
  name: z.string().trim().min(1, "Customer name is required").max(200),
  code: z.string().trim().max(50).nullable().optional(),
  company: z.string().trim().max(200).nullable().optional(),
  email: z.preprocess(
    (v) => (v === "" ? null : v),
    z.string().email("Enter a valid email address").nullable().optional(),
  ),
  phone: z.string().trim().max(50).nullable().optional(),
  billingAddress: z.string().trim().max(500).nullable().optional(),
  billingCity: z.string().trim().max(100).nullable().optional(),
  billingState: z.string().trim().max(100).nullable().optional(),
  billingCountry: z.string().trim().max(100).nullable().optional(),
  billingPostalCode: z.string().trim().max(20).nullable().optional(),
  shippingAddress: z.string().trim().max(500).nullable().optional(),
  shippingCity: z.string().trim().max(100).nullable().optional(),
  shippingState: z.string().trim().max(100).nullable().optional(),
  shippingCountry: z.string().trim().max(100).nullable().optional(),
  shippingPostalCode: z.string().trim().max(20).nullable().optional(),
  taxId: z.string().trim().max(100).nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
  isActive: z.boolean().optional(),
});

export const updateCustomerSchema = createCustomerSchema.partial();

export const listCustomersQuerySchema = listQuerySchema.extend({
  status: z.enum(["active", "inactive"]).optional(),
});

export type CustomerIdParam = z.infer<typeof customerIdParamSchema>;
export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
export type ListCustomersQuery = z.infer<typeof listCustomersQuerySchema>;
