import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { ProductType, UpdateProductTypePayload } from "@/types/product-type";
import { productTypesKeys } from "./query-keys";

export function useUpdateProductType(id: string) {
  const queryClient = useQueryClient();

  return useMutation<ProductType, ApiError, UpdateProductTypePayload>({
    mutationFn: (payload) => apiClient.patch<ProductType>(`/products/product-types/${id}`, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(productTypesKeys.detail(id), data);
      queryClient.invalidateQueries({ queryKey: productTypesKeys.all });
    },
  });
}
