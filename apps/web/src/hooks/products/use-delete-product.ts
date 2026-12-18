import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import { productsKeys } from "./query-keys";

export function useDeleteProduct() {
  const queryClient = useQueryClient();

  return useMutation<null, ApiError, string>({
    mutationFn: (id) => apiClient.delete<null>(`/products/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productsKeys.all });
    },
  });
}
