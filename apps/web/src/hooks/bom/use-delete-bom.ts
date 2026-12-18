import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import { bomKeys } from "./query-keys";

export function useDeleteBom() {
  const queryClient = useQueryClient();

  return useMutation<null, ApiError, string>({
    mutationFn: (id) => apiClient.delete<null>(`/bom/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bomKeys.all });
    },
  });
}
