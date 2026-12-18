import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { PaginatedStockOverview, StockOverviewParams } from "@/types/inventory";
import { buildStockOverviewQuery, inventoryKeys } from "./query-keys";

export function useStockOverview(params: StockOverviewParams) {
  return useQuery<PaginatedStockOverview, ApiError>({
    queryKey: inventoryKeys.stockOverviewList(params),
    queryFn: () =>
      apiClient.get<PaginatedStockOverview>(
        `/inventory/stock-overview${buildStockOverviewQuery(params)}`,
      ),
    placeholderData: keepPreviousData,
  });
}
