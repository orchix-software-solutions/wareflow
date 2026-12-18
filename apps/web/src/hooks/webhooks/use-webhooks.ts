import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { PaginatedWebhooks, WebhookListParams } from "@/types/webhook";
import { buildWebhookQuery, webhooksKeys } from "./query-keys";

export function useWebhooks(params: WebhookListParams) {
  return useQuery<PaginatedWebhooks, ApiError>({
    queryKey: webhooksKeys.list(params),
    queryFn: () => apiClient.get<PaginatedWebhooks>(`/webhooks${buildWebhookQuery(params)}`),
    placeholderData: keepPreviousData,
  });
}
