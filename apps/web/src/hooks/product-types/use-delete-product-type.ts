import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import { productTypesKeys } from "./query-keys";

export function useDeleteProductType() {
  const queryClient = useQueryClient();

  return useMutation<null, ApiError, string>({
    mutationFn: (id) => apiClient.delete<null>(`/products/product-types/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productTypesKeys.all });
    },
  });
}
