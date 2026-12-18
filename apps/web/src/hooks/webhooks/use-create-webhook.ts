import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { CreateWebhookPayload, Webhook } from "@/types/webhook";
import { webhooksKeys } from "./query-keys";

export function useCreateWebhook() {
  const queryClient = useQueryClient();

  return useMutation<Webhook, ApiError, CreateWebhookPayload>({
    mutationFn: (payload) => apiClient.post<Webhook>("/webhooks", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: webhooksKeys.all });
    },
  });
}
