import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { PurchaseOrder } from "@/types/purchase-order";
import { purchaseOrdersKeys } from "./query-keys";

/**
 * Cancels a purchase order by id. Separate from `useUpdatePurchaseOrder(id)`
 * (which needs a fixed id at hook-call time) because Cancel is triggered
 * from row actions on the list/detail pages where the target id varies.
 */
export function useCancelPurchaseOrder() {
  const queryClient = useQueryClient();

  return useMutation<PurchaseOrder, ApiError, string>({
    mutationFn: (id) =>
      apiClient.put<PurchaseOrder>(`/purchases/purchase-orders/${id}`, { status: "cancelled" }),
    onSuccess: (data) => {
      queryClient.setQueryData(purchaseOrdersKeys.detail(data.id), data);
      queryClient.invalidateQueries({ queryKey: purchaseOrdersKeys.lists() });
    },
  });
}
