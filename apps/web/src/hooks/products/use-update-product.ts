import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Product } from "@/types/product";
import { productsKeys } from "./query-keys";

export function useUpdateProduct(id: string) {
  const queryClient = useQueryClient();

  return useMutation<Product, ApiError, FormData>({
    mutationFn: (formData) => apiClient.patchForm<Product>(`/products/${id}`, formData),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: productsKeys.all });
      queryClient.setQueryData(productsKeys.detail(id), data);
    },
  });
}
