import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { ThemeSettings } from "@/types/theme-settings";

export const THEME_SETTINGS_QUERY_KEY = ["theme-settings"] as const;

export function useThemeSettings() {
  return useQuery<ThemeSettings, ApiError>({
    queryKey: THEME_SETTINGS_QUERY_KEY,
    queryFn: () => apiClient.get<ThemeSettings>("/settings/theme"),
    staleTime: Infinity,
  });
}
