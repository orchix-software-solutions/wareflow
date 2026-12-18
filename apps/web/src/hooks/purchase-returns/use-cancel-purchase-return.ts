import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { PurchaseReturn } from "@/types/purchase-return";
import { purchaseReturnsKeys } from "./query-keys";
import { invalidatePurchaseReturnQueries } from "./invalidate";

/**
 * Cancels a draft or completed return. Cancelling a completed return does not
 * reverse its inventory effect (by backend design) — it only stops the return
 * from counting toward future returnable-quantity checks, so no inventory/
 * stock-movements invalidation is needed here.
 */
export function useCancelPurchaseReturn() {
  const queryClient = useQueryClient();

  return useMutation<PurchaseReturn, ApiError, string>({
    mutationFn: (id) => apiClient.post<PurchaseReturn>(`/purchases/returns/${id}/cancel`),
    onSuccess: (data) => {
      queryClient.setQueryData(purchaseReturnsKeys.detail(data.id), data);
      invalidatePurchaseReturnQueries(queryClient, data);
    },
  });
}
