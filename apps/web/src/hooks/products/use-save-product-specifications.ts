import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import { productsKeys } from "./query-keys";

export function useSaveProductSpecifications(productId: string) {
  const qc = useQueryClient();
  return useMutation<unknown, ApiError, Record<string, string>>({
    mutationFn: (specificationsData) =>
      apiClient.put(`/products/${productId}/specifications`, { specificationsData }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: productsKeys.detail(productId) });
    },
  });
}
