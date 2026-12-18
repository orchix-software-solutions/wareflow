import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { WhatsAppSession } from "@/types/whatsapp";

export function useWhatsApp({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery<WhatsAppSession, ApiError>({
    queryKey: ["whatsapp"],
    queryFn: () => apiClient.get<WhatsAppSession>("/settings/whatsapp"),
    enabled,
  });
}
