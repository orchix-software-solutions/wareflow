import type { FastifyInstance } from "fastify";
import { asyncHandler } from "@/core";
import { authenticate, requirePermission } from "@/infra";
import {
  createWebhookController,
  deleteWebhookController,
  getWebhookController,
  listWebhookEventsController,
  listWebhooksController,
  updateWebhookController,
} from "./webhooks.controller";

const BASE_PATH = "/api/webhooks";

export async function webhooksRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    `${BASE_PATH}/events`,
    {
      preHandler: [authenticate, requirePermission("settings.view")],
      schema: { tags: ["Webhooks"], summary: "List the events webhooks can subscribe to" },
    },
    asyncHandler(listWebhookEventsController),
  );

  fastify.get(
    BASE_PATH,
    {
      preHandler: [authenticate, requirePermission("settings.view")],
      schema: { tags: ["Webhooks"], summary: "List webhooks (paginated, searchable)" },
    },
    asyncHandler(listWebhooksController),
  );

  fastify.get(
    `${BASE_PATH}/:id`,
    {
      preHandler: [authenticate, requirePermission("settings.view")],
      schema: { tags: ["Webhooks"], summary: "Get a single webhook with recent deliveries" },
    },
    asyncHandler(getWebhookController),
  );

  fastify.post(
    BASE_PATH,
    {
      preHandler: [authenticate, requirePermission("settings.edit")],
      schema: { tags: ["Webhooks"], summary: "Create a webhook" },
    },
    asyncHandler(createWebhookController),
  );

  fastify.patch(
    `${BASE_PATH}/:id`,
    {
      preHandler: [authenticate, requirePermission("settings.edit")],
      schema: { tags: ["Webhooks"], summary: "Update a webhook" },
    },
    asyncHandler(updateWebhookController),
  );

  fastify.delete(
    `${BASE_PATH}/:id`,
    {
      preHandler: [authenticate, requirePermission("settings.edit")],
      schema: { tags: ["Webhooks"], summary: "Delete a webhook (soft delete)" },
    },
    asyncHandler(deleteWebhookController),
  );
}
