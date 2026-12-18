import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { SalesOrderSummary } from "@/types/sales-order";
import { salesOrdersKeys } from "./query-keys";

export function useSalesOrderSummary() {
  return useQuery<SalesOrderSummary, ApiError>({
    queryKey: salesOrdersKeys.summary(),
    queryFn: () => apiClient.get<SalesOrderSummary>("/sales/orders/summary"),
  });
}
