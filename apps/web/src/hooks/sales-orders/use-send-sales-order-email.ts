import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { SalesOrder, SendSalesOrderEmailPayload } from "@/types/sales-order";
import { salesOrdersKeys } from "./query-keys";

export function useSendSalesOrderEmail(id: string) {
  const queryClient = useQueryClient();

  return useMutation<SalesOrder, ApiError, SendSalesOrderEmailPayload>({
    mutationFn: (payload) => apiClient.post<SalesOrder>(`/sales/orders/${id}/send-email`, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(salesOrdersKeys.detail(id), data);
      queryClient.invalidateQueries({ queryKey: salesOrdersKeys.lists() });
    },
  });
}
