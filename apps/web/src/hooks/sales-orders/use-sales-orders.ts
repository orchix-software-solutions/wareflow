import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { PaginatedSalesOrders, SalesOrderListParams } from "@/types/sales-order";
import { buildSalesOrderQuery, salesOrdersKeys } from "./query-keys";

export function useSalesOrders(params: SalesOrderListParams) {
  return useQuery<PaginatedSalesOrders, ApiError>({
    queryKey: salesOrdersKeys.list(params),
    queryFn: () =>
      apiClient.get<PaginatedSalesOrders>(`/sales/orders${buildSalesOrderQuery(params)}`),
    placeholderData: keepPreviousData,
  });
}
