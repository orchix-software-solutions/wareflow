import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { SalesOrder } from "@/types/sales-order";
import { salesOrdersKeys } from "./query-keys";

export function fetchSalesOrder(id: string): Promise<SalesOrder> {
  return apiClient.get<SalesOrder>(`/sales/orders/${id}`);
}

export function useSalesOrder(id: string | undefined) {
  return useQuery<SalesOrder, ApiError>({
    queryKey: salesOrdersKeys.detail(id ?? ""),
    queryFn: () => fetchSalesOrder(id as string),
    enabled: Boolean(id),
  });
}
