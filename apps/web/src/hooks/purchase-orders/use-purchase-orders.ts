import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { PaginatedPurchaseOrders, PurchaseOrderListParams } from "@/types/purchase-order";
import { buildPurchaseOrderQuery, purchaseOrdersKeys } from "./query-keys";

export function usePurchaseOrders(params: PurchaseOrderListParams) {
  return useQuery<PaginatedPurchaseOrders, ApiError>({
    queryKey: purchaseOrdersKeys.list(params),
    queryFn: () =>
      apiClient.get<PaginatedPurchaseOrders>(
        `/purchases/purchase-orders${buildPurchaseOrderQuery(params)}`,
      ),
    placeholderData: keepPreviousData,
  });
}
