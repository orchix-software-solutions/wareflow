import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { PaginatedStockMovements, StockMovementsParams } from "@/types/stock-movements";
import { buildStockMovementsQuery, stockMovementsKeys } from "./query-keys";

export function useStockMovements(params: StockMovementsParams) {
  return useQuery<PaginatedStockMovements, ApiError>({
    queryKey: stockMovementsKeys.list(params),
    queryFn: () =>
      apiClient.get<PaginatedStockMovements>(
        `/inventory/stock-movements${buildStockMovementsQuery(params)}`,
      ),
    placeholderData: keepPreviousData,
  });
}
