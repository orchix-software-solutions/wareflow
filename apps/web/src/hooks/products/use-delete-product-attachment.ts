import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import { productsKeys } from "./query-keys";

export function useDeleteProductAttachment(productId: string) {
  const qc = useQueryClient();
  return useMutation<unknown, ApiError, string>({
    mutationFn: (attachmentId) =>
      apiClient.delete(`/products/${productId}/attachments/${attachmentId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: productsKeys.detail(productId) });
    },
  });
}
