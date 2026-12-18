import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import {
  getWhatsAppSessionController,
  connectWhatsAppController,
  disconnectWhatsAppController,
  getWhatsAppQrController,
  getWhatsAppStatusController,
  regenerateWhatsAppQrController,
} from "./whatsapp.controller";

export async function whatsappRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    "/api/settings/whatsapp",
    {
      preHandler: [authenticate, requirePermission("settings.view")],
      schema: { tags: ["Settings"], summary: "Get WhatsApp session" },
    },
    asyncHandler(getWhatsAppSessionController),
  );

  fastify.post(
    "/api/settings/whatsapp/connect",
    {
      preHandler: [authenticate, requirePermission("settings.edit")],
      schema: { tags: ["Settings"], summary: "Start a WhatsApp connection" },
    },
    asyncHandler(connectWhatsAppController),
  );

  fastify.post(
    "/api/settings/whatsapp/disconnect",
    {
      preHandler: [authenticate, requirePermission("settings.edit")],
      schema: { tags: ["Settings"], summary: "Disconnect the WhatsApp session" },
    },
    asyncHandler(disconnectWhatsAppController),
  );

  fastify.get(
    "/api/settings/whatsapp/qr",
    {
      preHandler: [authenticate, requirePermission("settings.edit")],
      schema: { tags: ["Settings"], summary: "Get the WhatsApp pairing QR code" },
    },
    asyncHandler(getWhatsAppQrController),
  );

  fastify.get(
    "/api/settings/whatsapp/status",
    {
      preHandler: [authenticate, requirePermission("settings.view")],
      schema: { tags: ["Settings"], summary: "Poll the live WhatsApp connection status" },
    },
    asyncHandler(getWhatsAppStatusController),
  );

  fastify.post(
    "/api/settings/whatsapp/regenerate-qr",
    {
      preHandler: [authenticate, requirePermission("settings.edit")],
      schema: { tags: ["Settings"], summary: "Regenerate the WhatsApp pairing QR code" },
    },
    asyncHandler(regenerateWhatsAppQrController),
  );
}
