import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { CreatePurchaseOrderPayload, PurchaseOrder } from "@/types/purchase-order";
import { purchaseOrdersKeys } from "./query-keys";
import { idConfigKeys } from "@/hooks/id-configurations";

export function useCreatePurchaseOrder() {
  const queryClient = useQueryClient();

  return useMutation<PurchaseOrder, ApiError, CreatePurchaseOrderPayload>({
    mutationFn: (payload) => apiClient.post<PurchaseOrder>("/purchases/purchase-orders", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: purchaseOrdersKeys.all });
      queryClient.invalidateQueries({ queryKey: idConfigKeys.detail("purchase_orders") });
    },
  });
}
