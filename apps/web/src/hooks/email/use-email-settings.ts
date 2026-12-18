import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { EmailSettings } from "@/types/email";
import { EMAIL_SETTINGS_QUERY_KEY } from "./query-keys";

export function useEmailSettings() {
  return useQuery<EmailSettings, ApiError>({
    queryKey: EMAIL_SETTINGS_QUERY_KEY,
    queryFn: () => apiClient.get<EmailSettings>("/settings/email"),
  });
}
