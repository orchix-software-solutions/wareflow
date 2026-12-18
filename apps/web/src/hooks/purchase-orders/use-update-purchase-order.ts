import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { PurchaseOrder, UpdatePurchaseOrderPayload } from "@/types/purchase-order";
import { purchaseOrdersKeys } from "./query-keys";

export function useUpdatePurchaseOrder(id: string) {
  const queryClient = useQueryClient();

  return useMutation<PurchaseOrder, ApiError, UpdatePurchaseOrderPayload>({
    mutationFn: (payload) =>
      apiClient.put<PurchaseOrder>(`/purchases/purchase-orders/${id}`, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(purchaseOrdersKeys.detail(id), data);
      queryClient.invalidateQueries({ queryKey: purchaseOrdersKeys.lists() });
    },
  });
}
