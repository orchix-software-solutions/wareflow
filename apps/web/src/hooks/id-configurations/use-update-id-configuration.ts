import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { IdConfiguration, UpdateIdConfigurationPayload } from "@/types/id-configuration";
import { idConfigKeys } from "./query-keys";

export function useUpdateIdConfiguration(module: string) {
  const queryClient = useQueryClient();
  return useMutation<IdConfiguration, ApiError, UpdateIdConfigurationPayload>({
    mutationFn: (payload) =>
      apiClient.put<IdConfiguration>(`/settings/id-configurations/${module}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: idConfigKeys.all });
    },
  });
}
