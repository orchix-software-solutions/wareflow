import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { PurchaseReturn } from "@/types/purchase-return";
import { purchaseReturnsKeys } from "./query-keys";
import { invalidatePurchaseReturnQueries } from "./invalidate";

/** Completes a draft return: server posts stock movements and updates inventory/warehouse. */
export function useCompletePurchaseReturn() {
  const queryClient = useQueryClient();

  return useMutation<PurchaseReturn, ApiError, string>({
    mutationFn: (id) => apiClient.post<PurchaseReturn>(`/purchases/returns/${id}/complete`),
    onSuccess: (data) => {
      queryClient.setQueryData(purchaseReturnsKeys.detail(data.id), data);
      invalidatePurchaseReturnQueries(queryClient, data, { full: true });
    },
  });
}
