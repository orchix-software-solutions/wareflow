import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { GeneralSettings, UpdateGeneralSettingsPayload } from "@/types/general-settings";
import { writeSettingsCache } from "@/lib/settings-cache";
import { GENERAL_SETTINGS_QUERY_KEY, GENERAL_SETTINGS_CACHE_KEY } from "./use-general-settings";

export function useUpdateGeneralSettings() {
  const queryClient = useQueryClient();

  return useMutation<GeneralSettings, ApiError, UpdateGeneralSettingsPayload>({
    mutationFn: (payload) => apiClient.put<GeneralSettings>("/settings/general", payload),
    onSuccess: (data) => {
      queryClient.setQueryData(GENERAL_SETTINGS_QUERY_KEY, data);
      writeSettingsCache(GENERAL_SETTINGS_CACHE_KEY, data);
    },
  });
}
