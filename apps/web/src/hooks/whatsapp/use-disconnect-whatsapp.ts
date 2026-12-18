import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { WhatsAppSession } from "@/types/whatsapp";

export function useDisconnectWhatsApp() {
  const queryClient = useQueryClient();

  return useMutation<WhatsAppSession, ApiError, void>({
    mutationFn: () => apiClient.post<WhatsAppSession>("/settings/whatsapp/disconnect"),
    onSuccess: (data) => {
      queryClient.setQueryData(["whatsapp"], data);
    },
  });
}
