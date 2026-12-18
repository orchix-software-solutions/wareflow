import { BadRequestError, NotFoundError } from "@/core";
import { env } from "@/config/env";
import { assertPublicUrl } from "@/infra/public-url";

async function checkWebhookUrl(url: string): Promise<void> {
  try {
    await assertPublicUrl(url, env.WEBHOOK_ALLOW_PRIVATE);
  } catch (error) {
    throw new BadRequestError(error instanceof Error ? error.message : "Invalid webhook URL");
  }
}
import { buildPaginationMeta, type PaginationMeta } from "@/types/common";
import type { Webhook, WebhookDelivery, NewWebhook } from "@wareflow/db";
import type { WebhookResponse, WebhookDeliveryResponse } from "./webhooks.types";
import type {
  CreateWebhookInput,
  ListWebhooksQuery,
  UpdateWebhookInput,
} from "./webhooks.validator";
import { listWebhookEvents, type WebhookEventDefinition } from "./webhooks.events";
import * as webhooksRepository from "./webhooks.repository";

export function listEvents(): readonly WebhookEventDefinition[] {
  return listWebhookEvents();
}

function mapDelivery(delivery: WebhookDelivery): WebhookDeliveryResponse {
  return {
    id: delivery.id,
    event: delivery.event,
    statusCode: delivery.statusCode,
    responseTime: delivery.responseTimeMs,
    deliveredAt: delivery.createdAt.toISOString(),
    status: delivery.success ? "success" : "failed",
  };
}

interface ToResponseOptions {
  includeSecret?: boolean;
  deliveries?: WebhookDelivery[];
}

function toResponse(webhook: Webhook, options: ToResponseOptions = {}): WebhookResponse {
  return {
    id: webhook.id,
    name: webhook.name,
    url: webhook.url,
    description: webhook.description ?? "",
    events: webhook.events,
    method: webhook.method as WebhookResponse["method"],
    contentType: webhook.contentType as WebhookResponse["contentType"],
    timeout: webhook.timeout,
    retryAttempts: webhook.retryAttempts,
    enableSignature: webhook.enableSignature,
    secretKey: options.includeSecret ? webhook.secret : "",
    headerName: webhook.signatureHeader,
    status: webhook.isActive ? "active" : "inactive",
    lastDelivery: webhook.lastDeliveryAt ? webhook.lastDeliveryAt.toISOString() : null,
    lastResponseCode: webhook.lastResponseCode,
    createdAt: webhook.createdAt.toISOString(),
    updatedAt: webhook.updatedAt.toISOString(),
    deliveries: (options.deliveries ?? []).map(mapDelivery),
  };
}

function parseEventFilter(event?: string): string[] | undefined {
  if (!event) return undefined;
  const events = event
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  return events.length > 0 ? events : undefined;
}

export async function listWebhooks(
  query: ListWebhooksQuery,
): Promise<{ data: WebhookResponse[]; meta: PaginationMeta }> {
  const { rows, total } = await webhooksRepository.listWebhooks({
    page: query.page,
    limit: query.limit,
    search: query.search,
    status: query.status,
    events: parseEventFilter(query.event),
    sort: query.sort,
    order: query.order,
  });

  return {
    data: rows.map((webhook) => toResponse(webhook)),
    meta: buildPaginationMeta(total, query.page, query.limit),
  };
}

/** The signing secret is only returned to callers who may edit settings. */
export async function getWebhook(id: string, includeSecret = false): Promise<WebhookResponse> {
  const webhook = await webhooksRepository.findWebhookById(id);
  if (!webhook) {
    throw new NotFoundError("Webhook", id);
  }
  const deliveries = await webhooksRepository.listRecentDeliveries(id);
  return toResponse(webhook, { includeSecret, deliveries });
}

export async function createWebhook(input: CreateWebhookInput): Promise<WebhookResponse> {
  await checkWebhookUrl(input.url);
  if (input.enableSignature && !input.secretKey) {
    throw new BadRequestError("A secret key is required when signature signing is enabled");
  }

  const created = await webhooksRepository.insertWebhook({
    name: input.name,
    url: input.url,
    description: input.description ?? null,
    events: input.events,
    method: input.method,
    contentType: input.contentType,
    timeout: input.timeout,
    retryAttempts: input.retryAttempts,
    enableSignature: input.enableSignature,
    secret: input.secretKey,
    signatureHeader: input.headerName,
    isActive: input.status === "active",
  });

  return toResponse(created, { includeSecret: true });
}

export async function updateWebhook(
  id: string,
  input: UpdateWebhookInput,
): Promise<WebhookResponse> {
  if (input.url !== undefined) await checkWebhookUrl(input.url);
  const existing = await webhooksRepository.findWebhookById(id);
  if (!existing) {
    throw new NotFoundError("Webhook", id);
  }

  const effectiveEnable = input.enableSignature ?? existing.enableSignature;
  const effectiveSecret = input.secretKey ?? existing.secret;
  if (effectiveEnable && !effectiveSecret) {
    throw new BadRequestError("A secret key is required when signature signing is enabled");
  }

  const changes: Partial<NewWebhook> = {};
  if (input.name !== undefined) changes.name = input.name;
  if (input.url !== undefined) changes.url = input.url;
  if (input.description !== undefined) changes.description = input.description ?? null;
  if (input.events !== undefined) changes.events = input.events;
  if (input.method !== undefined) changes.method = input.method;
  if (input.contentType !== undefined) changes.contentType = input.contentType;
  if (input.timeout !== undefined) changes.timeout = input.timeout;
  if (input.retryAttempts !== undefined) changes.retryAttempts = input.retryAttempts;
  if (input.enableSignature !== undefined) changes.enableSignature = input.enableSignature;
  if (input.secretKey !== undefined) changes.secret = input.secretKey;
  if (input.headerName !== undefined) changes.signatureHeader = input.headerName;
  if (input.status !== undefined) changes.isActive = input.status === "active";

  await webhooksRepository.updateWebhook(id, changes);
  return getWebhook(id, true);
}

export async function deleteWebhook(id: string): Promise<void> {
  const existing = await webhooksRepository.findWebhookById(id);
  if (!existing) {
    throw new NotFoundError("Webhook", id);
  }
  await webhooksRepository.softDeleteWebhook(id);
}
