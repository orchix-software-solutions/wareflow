import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Product } from "@/types/product";
import { productsKeys } from "./query-keys";
import { idConfigKeys } from "@/hooks/id-configurations";

export function useCreateProduct() {
  const queryClient = useQueryClient();

  return useMutation<Product, ApiError, FormData>({
    mutationFn: (formData) => apiClient.postForm<Product>("/products", formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productsKeys.all });
      queryClient.invalidateQueries({ queryKey: idConfigKeys.detail("products") });
    },
  });
}
