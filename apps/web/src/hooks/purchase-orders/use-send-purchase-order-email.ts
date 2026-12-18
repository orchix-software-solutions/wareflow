import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { PurchaseOrder, SendPurchaseOrderEmailPayload } from "@/types/purchase-order";
import { purchaseOrdersKeys } from "./query-keys";

export function useSendPurchaseOrderEmail(id: string) {
  const queryClient = useQueryClient();

  return useMutation<PurchaseOrder, ApiError, SendPurchaseOrderEmailPayload>({
    mutationFn: (payload) =>
      apiClient.post<PurchaseOrder>(`/purchases/purchase-orders/${id}/send-email`, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(purchaseOrdersKeys.detail(id), data);
      queryClient.invalidateQueries({ queryKey: purchaseOrdersKeys.lists() });
    },
  });
}
