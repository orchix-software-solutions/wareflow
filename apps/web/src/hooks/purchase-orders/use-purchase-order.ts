import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { PurchaseOrder } from "@/types/purchase-order";
import { purchaseOrdersKeys } from "./query-keys";

/** Full detail fetch (with items) — the list endpoint omits items to avoid N+1 joins. */
export function fetchPurchaseOrder(id: string): Promise<PurchaseOrder> {
  return apiClient.get<PurchaseOrder>(`/purchases/purchase-orders/${id}`);
}

export function usePurchaseOrder(id: string | undefined) {
  return useQuery<PurchaseOrder, ApiError>({
    queryKey: purchaseOrdersKeys.detail(id ?? ""),
    queryFn: () => fetchPurchaseOrder(id as string),
    enabled: Boolean(id),
  });
}
