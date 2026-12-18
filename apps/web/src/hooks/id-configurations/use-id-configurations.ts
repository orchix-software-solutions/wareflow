import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/services/api-client";
import type { IdConfiguration } from "@/types/id-configuration";
import { idConfigKeys } from "./query-keys";

export function useIdConfigurations() {
  return useQuery<IdConfiguration[]>({
    queryKey: idConfigKeys.lists(),
    queryFn: () => apiClient.get<IdConfiguration[]>("/settings/id-configurations"),
  });
}
