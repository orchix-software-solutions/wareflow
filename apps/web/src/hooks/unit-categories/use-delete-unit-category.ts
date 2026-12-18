import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import { unitCategoriesKeys } from "./query-keys";

export function useDeleteUnitCategory() {
  const queryClient = useQueryClient();

  return useMutation<null, ApiError, string>({
    mutationFn: (id) => apiClient.delete<null>(`/products/unit-categories/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: unitCategoriesKeys.all });
    },
  });
}
