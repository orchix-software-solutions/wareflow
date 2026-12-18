import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { StockMovementDetail } from "@/types/stock-movements";
import { stockMovementsKeys } from "./query-keys";

export function useStockMovementDetail(id: string | undefined) {
  return useQuery<StockMovementDetail, ApiError>({
    queryKey: stockMovementsKeys.detail(id ?? ""),
    queryFn: () => apiClient.get<StockMovementDetail>(`/inventory/stock-movements/${id}`),
    enabled: Boolean(id),
  });
}
