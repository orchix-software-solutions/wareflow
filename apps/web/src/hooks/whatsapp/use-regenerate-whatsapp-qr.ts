import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { WhatsAppQrCode } from "@/types/whatsapp";

export function useRegenerateWhatsAppQr() {
  const queryClient = useQueryClient();

  return useMutation<WhatsAppQrCode, ApiError, void>({
    mutationFn: () => apiClient.post<WhatsAppQrCode>("/settings/whatsapp/regenerate-qr"),
    onSuccess: (data) => {
      queryClient.setQueryData(["whatsapp", "qr"], data);
    },
  });
}
