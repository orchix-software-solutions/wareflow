import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Bom, UpdateBomPayload } from "@/types/bom";
import { bomKeys } from "./query-keys";

export function useUpdateBom(id: string) {
  const queryClient = useQueryClient();

  return useMutation<Bom, ApiError, UpdateBomPayload>({
    mutationFn: (payload) => apiClient.patch<Bom>(`/bom/${id}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bomKeys.all });
    },
  });
}
