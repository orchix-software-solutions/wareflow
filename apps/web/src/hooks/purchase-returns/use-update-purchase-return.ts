import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { PurchaseReturn, UpdatePurchaseReturnPayload } from "@/types/purchase-return";
import { purchaseReturnsKeys } from "./query-keys";
import { invalidatePurchaseReturnQueries } from "./invalidate";

export function useUpdatePurchaseReturn(id: string) {
  const queryClient = useQueryClient();

  return useMutation<PurchaseReturn, ApiError, UpdatePurchaseReturnPayload>({
    mutationFn: (payload) => apiClient.put<PurchaseReturn>(`/purchases/returns/${id}`, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(purchaseReturnsKeys.detail(id), data);
      invalidatePurchaseReturnQueries(queryClient, data);
    },
  });
}
