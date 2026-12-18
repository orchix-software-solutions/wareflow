import { z } from "zod";

const baseFields = {
  fromName: z.string().trim().max(200).nullable().optional(),
  fromEmail: z.string().trim().email().nullable().optional(),
  replyTo: z.string().trim().email().nullable().optional(),
  connectionTimeout: z.coerce.number().int().positive().nullable().optional(),
  socketTimeout: z.coerce.number().int().positive().nullable().optional(),
};

const smtpVariantSchema = z.object({
  provider: z.literal("smtp"),
  ...baseFields,
  smtpHost: z.string().trim().min(1, "SMTP host is required"),
  smtpPort: z.coerce.number().int().min(1).max(65535),
  smtpSecure: z.boolean().optional(),
  smtpUsername: z.string().trim().min(1, "SMTP username is required"),
  // Omitted/blank = keep the currently stored secret (see email.service.ts) — never required.
  smtpPassword: z.string().trim().optional(),
  smtpIgnoreTls: z.boolean().optional(),
  smtpRequireTls: z.boolean().optional(),
});

const gmailVariantSchema = z.object({
  provider: z.literal("gmail"),
  ...baseFields,
  gmailEmail: z.string().trim().email("Invalid Gmail address"),
  // Omitted/blank = keep the currently stored secret (see email.service.ts) — never required.
  gmailAppPassword: z.string().trim().optional(),
});

export const updateEmailSettingsSchema = z.discriminatedUnion("provider", [
  smtpVariantSchema,
  gmailVariantSchema,
]);

export const sendTestEmailSchema = z.object({
  recipientEmail: z.string().trim().email("Invalid email address"),
});

export type UpdateEmailSettingsInput = z.infer<typeof updateEmailSettingsSchema>;
export type SendTestEmailInput = z.infer<typeof sendTestEmailSchema>;
