import { env } from "@/config/env";
import { assertPublicUrl } from "@/infra/public-url";
import { createHmac } from "node:crypto";
import { logger } from "@/core";
import { currentOrgId, outsideOrg, withOrg, type Webhook } from "@wareflow/db";
import * as webhooksRepository from "./webhooks.repository";

interface EventEnvelope {
  event: string;
  timestamp: string;
  data: unknown;
}

interface DeliveryOutcome {
  statusCode: number | null;
  success: boolean;
  error: string | null;
  responseTimeMs: number;
}

const RETRY_BACKOFF_MS = 500;

function buildRequestBody(
  contentType: string,
  envelope: EventEnvelope,
): { body: string; contentTypeHeader: string } {
  if (contentType === "form") {
    const params = new URLSearchParams();
    params.set("event", envelope.event);
    params.set("timestamp", envelope.timestamp);
    params.set("data", JSON.stringify(envelope.data));
    return { body: params.toString(), contentTypeHeader: "application/x-www-form-urlencoded" };
  }
  return { body: JSON.stringify(envelope), contentTypeHeader: "application/json" };
}

/** HMAC-SHA256 hex signature of the exact request body, prefixed `sha256=`. */
function signBody(secret: string, body: string): string {
  return "sha256=" + createHmac("sha256", secret).update(body).digest("hex");
}

async function sendOnce(
  webhook: Webhook,
  body: string,
  headers: Record<string, string>,
): Promise<DeliveryOutcome> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), webhook.timeout * 1000);
  const start = performance.now();
  try {
    await assertPublicUrl(webhook.url, env.WEBHOOK_ALLOW_PRIVATE);
    const response = await fetch(webhook.url, {
      method: webhook.method,
      headers,
      body,
      signal: controller.signal,
      // A public URL could redirect to an internal one; don't follow.
      redirect: "manual",
    });
    // Drain the body so the connection can be reused/closed.
    await response.text().catch(() => undefined);
    return {
      statusCode: response.status,
      success: response.ok,
      error: response.ok ? null : `HTTP ${response.status}`,
      responseTimeMs: Math.round(performance.now() - start),
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.name === "AbortError"
          ? `Request timed out after ${webhook.timeout}s`
          : error.message
        : "Unknown delivery error";
    return {
      statusCode: null,
      success: false,
      error: message,
      responseTimeMs: Math.round(performance.now() - start),
    };
  } finally {
    clearTimeout(timer);
  }
}

async function deliverToWebhook(
  orgId: string,
  webhook: Webhook,
  envelope: EventEnvelope,
): Promise<void> {
  const { body, contentTypeHeader } = buildRequestBody(webhook.contentType, envelope);

  const headers: Record<string, string> = {
    "Content-Type": contentTypeHeader,
    "User-Agent": "WareFlow-Webhooks/1.0",
    "X-WareFlow-Event": envelope.event,
  };
  if (webhook.enableSignature && webhook.secret) {
    headers[webhook.signatureHeader] = signBody(webhook.secret, body);
  }

  const maxAttempts = 1 + Math.max(0, webhook.retryAttempts);
  let outcome: DeliveryOutcome | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    outcome = await sendOnce(webhook, body, headers);

    const result = outcome;
    await withOrg(orgId, () =>
      webhooksRepository.insertDelivery({
        webhookId: webhook.id,
        event: envelope.event,
        statusCode: result.statusCode,
        responseTimeMs: result.responseTimeMs,
        success: result.success,
        error: result.error,
      }),
    );

    if (outcome.success) {
      break;
    }
    if (attempt < maxAttempts) {
      await new Promise((resolve) => setTimeout(resolve, RETRY_BACKOFF_MS * attempt));
    }
  }

  if (outcome) {
    const { statusCode } = outcome;
    await withOrg(orgId, () =>
      webhooksRepository.updateLastDelivery(webhook.id, new Date(), statusCode),
    );
  }
}

async function runDispatch(orgId: string, event: string, payload: unknown): Promise<void> {
  const subscribers = await withOrg(orgId, () =>
    webhooksRepository.findActiveWebhooksForEvent(event),
  );
  if (subscribers.length === 0) {
    return;
  }

  const envelope: EventEnvelope = {
    event,
    timestamp: new Date().toISOString(),
    data: payload,
  };

  const results = await Promise.allSettled(
    subscribers.map((webhook) => deliverToWebhook(orgId, webhook, envelope)),
  );

  for (const result of results) {
    if (result.status === "rejected") {
      logger.error({ event, err: result.reason }, "Webhook delivery threw unexpectedly");
    }
  }
}

/**
 * Fire-and-forget entry point. Finds every active webhook subscribed to `event`
 * and delivers the payload asynchronously — the caller is never blocked and
 * delivery failures never surface to the originating request.
 */
export function dispatchWebhookEvent(event: string, payload: unknown): void {
  const orgId = currentOrgId();
  if (!orgId) {
    logger.warn({ event }, "Webhook event emitted outside a tenant context — dropped");
    return;
  }
  // Detached from the request transaction (it will have committed by the time delivery runs);
  // each DB touch opens its own short withOrg(orgId) transaction.
  void outsideOrg(() => runDispatch(orgId, event, payload)).catch((error) => {
    logger.error({ event, err: error }, "Webhook dispatch failed");
  });
}
