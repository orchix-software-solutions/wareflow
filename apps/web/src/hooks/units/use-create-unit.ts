import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Unit, CreateUnitPayload } from "@/types/unit";
import { unitsKeys } from "./query-keys";
import { idConfigKeys } from "@/hooks/id-configurations";

export function useCreateUnit() {
  const queryClient = useQueryClient();

  return useMutation<Unit, ApiError, CreateUnitPayload>({
    mutationFn: (payload) => apiClient.post<Unit>("/products/units", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: unitsKeys.all });
      queryClient.invalidateQueries({ queryKey: idConfigKeys.detail("units") });
    },
  });
}
