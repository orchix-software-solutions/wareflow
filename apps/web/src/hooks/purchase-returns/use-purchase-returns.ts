import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { PaginatedPurchaseReturns, PurchaseReturnListParams } from "@/types/purchase-return";
import { buildPurchaseReturnQuery, purchaseReturnsKeys } from "./query-keys";

export function usePurchaseReturns(params: PurchaseReturnListParams) {
  return useQuery<PaginatedPurchaseReturns, ApiError>({
    queryKey: purchaseReturnsKeys.list(params),
    queryFn: () =>
      apiClient.get<PaginatedPurchaseReturns>(
        `/purchases/returns${buildPurchaseReturnQuery(params)}`,
      ),
    placeholderData: keepPreviousData,
  });
}
