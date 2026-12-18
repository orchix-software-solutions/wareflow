import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { WebhookEvent } from "@/types/webhook";
import { webhooksKeys } from "./query-keys";

/** The catalogue of events a webhook can subscribe to, sourced from the backend registry. */
export function useWebhookEvents() {
  return useQuery<WebhookEvent[], ApiError>({
    queryKey: webhooksKeys.events(),
    queryFn: () => apiClient.get<WebhookEvent[]>("/webhooks/events"),
    staleTime: 5 * 60 * 1000,
  });
}
