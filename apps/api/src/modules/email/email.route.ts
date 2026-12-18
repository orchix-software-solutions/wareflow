import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import {
  getEmailSettingsController,
  sendTestEmailController,
  updateEmailSettingsController,
} from "./email.controller";

export async function emailRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    "/api/settings/email",
    {
      preHandler: [authenticate, requirePermission("settings.view")],
      schema: { tags: ["Settings"], summary: "Get email settings" },
    },
    asyncHandler(getEmailSettingsController),
  );

  fastify.put(
    "/api/settings/email",
    {
      preHandler: [authenticate, requirePermission("settings.edit")],
      schema: { tags: ["Settings"], summary: "Update email settings" },
    },
    asyncHandler(updateEmailSettingsController),
  );

  fastify.post(
    "/api/settings/email/test",
    {
      preHandler: [authenticate, requirePermission("settings.edit")],
      schema: {
        tags: ["Settings"],
        summary: "Send a test email using the currently configured provider",
      },
    },
    asyncHandler(sendTestEmailController),
  );
}
