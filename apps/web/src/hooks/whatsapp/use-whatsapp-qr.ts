import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { WhatsAppQrCode } from "@/types/whatsapp";

export function useWhatsAppQr(enabled: boolean) {
  return useQuery<WhatsAppQrCode, ApiError>({
    queryKey: ["whatsapp", "qr"],
    queryFn: () => apiClient.get<WhatsAppQrCode>("/settings/whatsapp/qr"),
    enabled,
  });
}
