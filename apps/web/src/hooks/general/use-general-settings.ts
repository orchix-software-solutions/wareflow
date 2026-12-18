import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { GeneralSettings } from "@/types/general-settings";
import { readSettingsCache, writeSettingsCache, settingsCacheKey } from "@/lib/settings-cache";

export const GENERAL_SETTINGS_QUERY_KEY = ["general-settings"] as const;
export const GENERAL_SETTINGS_CACHE_KEY = settingsCacheKey("general");

export function useGeneralSettings() {
  return useQuery<GeneralSettings, ApiError>({
    queryKey: GENERAL_SETTINGS_QUERY_KEY,
    queryFn: async () => {
      const data = await apiClient.get<GeneralSettings>("/settings/general");
      // Only writes when the response differs from the cached value.
      writeSettingsCache(GENERAL_SETTINGS_CACHE_KEY, data);
      return data;
    },
    // Hydrate from localStorage so consumers render immediately on startup...
    initialData: () => readSettingsCache<GeneralSettings>(GENERAL_SETTINGS_CACHE_KEY),
    // ...but treat it as stale so a background revalidation always runs.
    initialDataUpdatedAt: 0,
  });
}
