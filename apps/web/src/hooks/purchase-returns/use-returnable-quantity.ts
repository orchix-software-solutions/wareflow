import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { ReturnableQuantity } from "@/types/purchase-return";
import { purchaseReturnsKeys } from "./query-keys";

/** Remaining returnable quantity for a single purchase order item. */
export function useReturnableQuantity(purchaseOrderItemId: string | undefined) {
  return useQuery<ReturnableQuantity, ApiError>({
    queryKey: purchaseReturnsKeys.returnableQuantity(purchaseOrderItemId ?? ""),
    queryFn: () =>
      apiClient.get<ReturnableQuantity>(
        `/purchases/returns/returnable-quantity/${purchaseOrderItemId}`,
      ),
    enabled: Boolean(purchaseOrderItemId),
  });
}
