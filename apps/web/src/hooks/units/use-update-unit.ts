import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Unit, UpdateUnitPayload } from "@/types/unit";
import { unitsKeys } from "./query-keys";

export function useUpdateUnit(id: string) {
  const queryClient = useQueryClient();

  return useMutation<Unit, ApiError, UpdateUnitPayload>({
    mutationFn: (payload) => apiClient.patch<Unit>(`/products/units/${id}`, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(unitsKeys.detail(id), data);
      queryClient.invalidateQueries({ queryKey: unitsKeys.all });
    },
  });
}
