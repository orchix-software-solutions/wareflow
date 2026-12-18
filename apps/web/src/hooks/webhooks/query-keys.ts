import type { WebhookListParams } from "@/types/webhook";

export const webhooksKeys = {
  all: ["webhooks"] as const,
  lists: () => [...webhooksKeys.all, "list"] as const,
  list: (params: WebhookListParams) => [...webhooksKeys.lists(), params] as const,
  detail: (id: string) => [...webhooksKeys.all, "detail", id] as const,
  events: () => [...webhooksKeys.all, "events"] as const,
};

export function buildWebhookQuery(params: WebhookListParams): string {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.search) searchParams.set("search", params.search);
  if (params.status) searchParams.set("status", params.status);
  if (params.events && params.events.length > 0) searchParams.set("event", params.events.join(","));
  if (params.sortby) searchParams.set("sort", params.sortby);
  if (params.order) searchParams.set("order", params.order);
  const query = searchParams.toString();
  return query ? `?${query}` : "";
}
