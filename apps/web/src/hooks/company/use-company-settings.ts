import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { CompanySettings } from "@/types/company-settings";

export const COMPANY_SETTINGS_QUERY_KEY = ["company-settings"] as const;

export function useCompanySettings(enabled = true) {
  return useQuery<CompanySettings, ApiError>({
    queryKey: COMPANY_SETTINGS_QUERY_KEY,
    queryFn: () => apiClient.get<CompanySettings>("/settings/company"),
    enabled,
  });
}
