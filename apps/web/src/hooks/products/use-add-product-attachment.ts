import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { ProductAttachmentItem } from "@/types/product";
import { productsKeys } from "./query-keys";

export function useAddProductAttachment(productId: string) {
  const qc = useQueryClient();
  return useMutation<ProductAttachmentItem, ApiError, FormData>({
    mutationFn: (fd) =>
      apiClient.postForm<ProductAttachmentItem>(`/products/${productId}/attachments`, fd),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: productsKeys.detail(productId) });
    },
  });
}
