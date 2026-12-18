import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/services/api-client";
import type { IdConfiguration } from "@/types/id-configuration";
import { idConfigKeys } from "./query-keys";

export function useIdConfiguration(module: string) {
  return useQuery<IdConfiguration>({
    queryKey: idConfigKeys.detail(module),
    queryFn: () => apiClient.get<IdConfiguration>(`/settings/id-configurations/${module}`),
    enabled: !!module,
  });
}
