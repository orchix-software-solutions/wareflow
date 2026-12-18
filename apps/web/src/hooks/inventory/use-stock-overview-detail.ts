import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { ProductStockDetail } from "@/types/inventory";
import { inventoryKeys } from "./query-keys";

export function useStockOverviewDetail(productId: string | undefined) {
  return useQuery<ProductStockDetail, ApiError>({
    queryKey: inventoryKeys.stockOverviewDetail(productId ?? ""),
    queryFn: () => apiClient.get<ProductStockDetail>(`/inventory/stock-overview/${productId}`),
    enabled: Boolean(productId),
  });
}
