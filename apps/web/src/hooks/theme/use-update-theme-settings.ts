import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { ThemeSettings, UpdateThemeSettingsPayload } from "@/types/theme-settings";
import { THEME_SETTINGS_QUERY_KEY } from "./use-theme-settings";

export function useUpdateThemeSettings() {
  const queryClient = useQueryClient();

  return useMutation<ThemeSettings, ApiError, UpdateThemeSettingsPayload>({
    mutationFn: (payload) => apiClient.put<ThemeSettings>("/settings/theme", payload),
    onSuccess: (data) => {
      queryClient.setQueryData(THEME_SETTINGS_QUERY_KEY, data);
    },
  });
}
