import { z } from "zod";

export const updateCompanySettingsSchema = z.object({
  companyName: z.string().min(1, "Company name is required"),
  email: z.string().email("Invalid email"),
  phone: z.string().min(1, "Phone is required"),
  website: z.string().optional().default(""),
  taxId: z.string().optional().default(""),
  addressLine1: z.string().optional().default(""),
  addressLine2: z.string().optional().default(""),
  city: z.string().optional().default(""),
  state: z.string().optional().default(""),
  country: z.string().optional().default(""),
  postalCode: z.string().optional().default(""),
});

export type UpdateCompanySettingsInput = z.infer<typeof updateCompanySettingsSchema>;

export const allowedLogoMimeTypeSchema = z.enum(["image/png", "image/jpeg", "image/svg+xml"]);
