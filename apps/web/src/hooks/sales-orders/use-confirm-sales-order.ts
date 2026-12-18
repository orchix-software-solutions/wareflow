import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { SalesOrder } from "@/types/sales-order";
import { salesOrdersKeys } from "./query-keys";

export function useConfirmSalesOrder() {
  const queryClient = useQueryClient();

  return useMutation<SalesOrder, ApiError, string>({
    mutationFn: (id) => apiClient.post<SalesOrder>(`/sales/orders/${id}/confirm`),
    onSuccess: (data) => {
      queryClient.setQueryData(salesOrdersKeys.detail(data.id), data);
      queryClient.invalidateQueries({ queryKey: salesOrdersKeys.lists() });
      queryClient.invalidateQueries({ queryKey: salesOrdersKeys.summary() });
    },
  });
}
