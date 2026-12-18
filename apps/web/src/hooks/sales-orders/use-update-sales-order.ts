import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { SalesOrder, UpdateSalesOrderPayload } from "@/types/sales-order";
import { salesOrdersKeys } from "./query-keys";

export function useUpdateSalesOrder(id: string) {
  const queryClient = useQueryClient();

  return useMutation<SalesOrder, ApiError, UpdateSalesOrderPayload>({
    mutationFn: (payload) => apiClient.put<SalesOrder>(`/sales/orders/${id}`, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(salesOrdersKeys.detail(id), data);
      queryClient.invalidateQueries({ queryKey: salesOrdersKeys.lists() });
      queryClient.invalidateQueries({ queryKey: salesOrdersKeys.summary() });
    },
  });
}
