import { useMutation } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { SendTestEmailResponse } from "@/types/email";

export function useSendTestEmail() {
  return useMutation<SendTestEmailResponse, ApiError, string>({
    mutationFn: (recipientEmail) =>
      apiClient.post<SendTestEmailResponse>("/settings/email/test", { recipientEmail }),
  });
}
