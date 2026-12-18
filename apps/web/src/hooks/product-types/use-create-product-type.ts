import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { ProductType, CreateProductTypePayload } from "@/types/product-type";
import { productTypesKeys } from "./query-keys";
import { idConfigKeys } from "@/hooks/id-configurations";

export function useCreateProductType() {
  const queryClient = useQueryClient();

  return useMutation<ProductType, ApiError, CreateProductTypePayload>({
    mutationFn: (payload) => apiClient.post<ProductType>("/products/product-types", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productTypesKeys.all });
      queryClient.invalidateQueries({ queryKey: idConfigKeys.detail("product_types") });
    },
  });
}
