import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { PurchaseReturn } from "@/types/purchase-return";
import { purchaseReturnsKeys } from "./query-keys";

/** Full detail fetch (with items) — the list endpoint omits items to avoid N+1 joins. */
export function fetchPurchaseReturn(id: string): Promise<PurchaseReturn> {
  return apiClient.get<PurchaseReturn>(`/purchases/returns/${id}`);
}

export function usePurchaseReturn(id: string | undefined) {
  return useQuery<PurchaseReturn, ApiError>({
    queryKey: purchaseReturnsKeys.detail(id ?? ""),
    queryFn: () => fetchPurchaseReturn(id as string),
    enabled: Boolean(id),
  });
}
