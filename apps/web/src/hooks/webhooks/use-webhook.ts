import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Webhook } from "@/types/webhook";
import { webhooksKeys } from "./query-keys";

export function useWebhook(id: string | undefined) {
  return useQuery<Webhook, ApiError>({
    queryKey: webhooksKeys.detail(id ?? ""),
    queryFn: () => apiClient.get<Webhook>(`/webhooks/${id}`),
    enabled: Boolean(id),
  });
}
