import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiResponse, HTTP_STATUS, validateRequest } from "@/core";
import * as webhooksService from "./webhooks.service";
import {
  createWebhookSchema,
  listWebhooksQuerySchema,
  updateWebhookSchema,
  webhookIdParamSchema,
  type CreateWebhookInput,
  type ListWebhooksQuery,
  type UpdateWebhookInput,
  type WebhookIdParam,
} from "./webhooks.validator";

export async function listWebhookEventsController(
  _request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(webhooksService.listEvents()));
}

export async function listWebhooksController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { query: listWebhooksQuerySchema });
  const query = request.query as ListWebhooksQuery;

  const { data, meta } = await webhooksService.listWebhooks(query);

  reply.status(HTTP_STATUS.OK).send(ApiResponse.paginated(data, meta));
}

export async function getWebhookController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: webhookIdParamSchema });
  const { id } = request.params as WebhookIdParam;

  const webhook = await webhooksService.getWebhook(
    id,
    request.permissions?.has("settings.edit") ?? false,
  );

  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(webhook));
}

export async function createWebhookController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { body: createWebhookSchema });
  const body = request.body as CreateWebhookInput;

  const webhook = await webhooksService.createWebhook(body);

  reply
    .status(HTTP_STATUS.CREATED)
    .send(ApiResponse.created(webhook, "Webhook created successfully"));
}

export async function updateWebhookController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: webhookIdParamSchema, body: updateWebhookSchema });
  const { id } = request.params as WebhookIdParam;
  const body = request.body as UpdateWebhookInput;

  const webhook = await webhooksService.updateWebhook(id, body);

  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(webhook, "Webhook updated successfully"));
}

export async function deleteWebhookController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: webhookIdParamSchema });
  const { id } = request.params as WebhookIdParam;

  await webhooksService.deleteWebhook(id);

  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(null, "Webhook deleted successfully"));
}
