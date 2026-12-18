import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { EmailSettings, UpdateEmailSettingsPayload } from "@/types/email";
import { EMAIL_SETTINGS_QUERY_KEY } from "./query-keys";

export function useUpdateEmailSettings() {
  const queryClient = useQueryClient();

  return useMutation<EmailSettings, ApiError, UpdateEmailSettingsPayload>({
    mutationFn: (payload) => apiClient.put<EmailSettings>("/settings/email", payload),
    onSuccess: (data) => {
      queryClient.setQueryData(EMAIL_SETTINGS_QUERY_KEY, data);
    },
  });
}
