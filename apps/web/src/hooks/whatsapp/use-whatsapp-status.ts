import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { WhatsAppSession } from "@/types/whatsapp";

export function useWhatsAppStatus(enabled: boolean) {
  const queryClient = useQueryClient();

  return useQuery<WhatsAppSession, ApiError>({
    queryKey: ["whatsapp", "status"],
    queryFn: async () => {
      const data = await apiClient.get<WhatsAppSession>("/settings/whatsapp/status");
      queryClient.setQueryData(["whatsapp"], data);
      return data;
    },
    enabled,
    refetchInterval: enabled ? 3000 : false,
  });
}
