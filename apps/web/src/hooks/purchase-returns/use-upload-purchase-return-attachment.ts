import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { PurchaseReturn } from "@/types/purchase-return";
import { purchaseReturnsKeys } from "./query-keys";

export function useUploadPurchaseReturnAttachment(id: string) {
  const queryClient = useQueryClient();

  return useMutation<PurchaseReturn, ApiError, File>({
    mutationFn: (file) => {
      const formData = new FormData();
      formData.append("attachment", file);
      return apiClient.postForm<PurchaseReturn>(`/purchases/returns/${id}/attachment`, formData);
    },
    onSuccess: (data) => {
      queryClient.setQueryData(purchaseReturnsKeys.detail(id), data);
    },
  });
}
