import { z } from "zod";
import { listQuerySchema } from "@/types/common";

export const supplierIdParamSchema = z.object({
  id: z.string().uuid("Invalid supplier id"),
});

export const documentIdParamSchema = z.object({
  id: z.string().uuid("Invalid supplier id"),
  documentId: z.string().uuid("Invalid document id"),
});

export const createSupplierSchema = z.object({
  name: z.string().trim().min(1, "Supplier name is required").max(200),
  contactPerson: z.string().trim().max(200).nullable().optional(),
  email: z.preprocess(
    (v) => (v === "" ? null : v),
    z.string().email("Enter a valid email address").nullable().optional(),
  ),
  phone: z.string().trim().max(50).nullable().optional(),
  website: z.preprocess(
    (v) => (v === "" ? null : v),
    z.string().trim().max(200).url("Enter a valid URL").nullable().optional(),
  ),
  taxId: z.string().trim().max(100).nullable().optional(),
  paymentTerms: z.string().min(1, "Payment terms are required"),
  addressLine1: z.string().trim().max(255).nullable().optional(),
  addressLine2: z.string().trim().max(255).nullable().optional(),
  city: z.string().trim().max(100).nullable().optional(),
  state: z.string().trim().max(100).nullable().optional(),
  country: z.string().trim().max(100).nullable().optional(),
  postalCode: z.string().trim().max(20).nullable().optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
  isActive: z.boolean().optional(),
});

export const updateSupplierSchema = createSupplierSchema.partial();

export const listSuppliersQuerySchema = listQuerySchema.extend({
  status: z.enum(["active", "inactive"]).optional(),
  paymentTerms: z.string().optional(),
});

export type SupplierIdParam = z.infer<typeof supplierIdParamSchema>;
export type DocumentIdParam = z.infer<typeof documentIdParamSchema>;
export type CreateSupplierInput = z.infer<typeof createSupplierSchema>;
export type UpdateSupplierInput = z.infer<typeof updateSupplierSchema>;
export type ListSuppliersQuery = z.infer<typeof listSuppliersQuerySchema>;
