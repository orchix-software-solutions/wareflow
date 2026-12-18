import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import { unitsKeys } from "./query-keys";

export function useDeleteUnit() {
  const queryClient = useQueryClient();

  return useMutation<null, ApiError, string>({
    mutationFn: (id) => apiClient.delete<null>(`/products/units/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: unitsKeys.all });
    },
  });
}
