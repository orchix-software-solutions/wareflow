import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { UpdateWebhookPayload, Webhook } from "@/types/webhook";
import { webhooksKeys } from "./query-keys";

export function useUpdateWebhook(id: string) {
  const queryClient = useQueryClient();

  return useMutation<Webhook, ApiError, UpdateWebhookPayload>({
    mutationFn: (payload) => apiClient.patch<Webhook>(`/webhooks/${id}`, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(webhooksKeys.detail(id), data);
      queryClient.invalidateQueries({ queryKey: webhooksKeys.all });
    },
  });
}
