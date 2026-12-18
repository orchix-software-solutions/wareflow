import { z } from "zod";
import { listQuerySchema } from "@/types/common";
import { isRegisteredEvent } from "./webhooks.events";

export const webhookIdParamSchema = z.object({
  id: z.string().uuid("Invalid webhook id"),
});

const webhookBaseSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(60, "Keep it under 60 characters"),
  url: z.string().trim().url("Enter a valid URL").max(2000),
  description: z.string().trim().max(500, "Keep it under 500 characters").nullable().optional(),
  events: z
    .array(z.string())
    .min(1, "Select at least one event")
    .refine((events) => events.every(isRegisteredEvent), {
      message: "One or more selected events are not supported",
    }),
  method: z.enum(["POST", "PUT", "PATCH"]),
  contentType: z.enum(["json", "form"]).default("json"),
  timeout: z.coerce.number().int().min(1).max(300).default(30),
  retryAttempts: z.coerce.number().int().min(0).max(10).default(3),
  enableSignature: z.boolean().default(false),
  secretKey: z.string().trim().max(200).default(""),
  headerName: z.string().trim().min(1).max(100).default("X-WareFlow-Signature"),
  status: z.enum(["active", "inactive"]).default("active"),
});

export const createWebhookSchema = webhookBaseSchema;
export const updateWebhookSchema = webhookBaseSchema.partial();

export const listWebhooksQuerySchema = listQuerySchema.extend({
  status: z.enum(["active", "inactive"]).optional(),
  event: z.string().optional(),
});

export type WebhookIdParam = z.infer<typeof webhookIdParamSchema>;
export type CreateWebhookInput = z.infer<typeof createWebhookSchema>;
export type UpdateWebhookInput = z.infer<typeof updateWebhookSchema>;
export type ListWebhooksQuery = z.infer<typeof listWebhooksQuerySchema>;
