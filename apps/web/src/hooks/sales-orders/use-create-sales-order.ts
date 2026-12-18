import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { CreateSalesOrderPayload, SalesOrder } from "@/types/sales-order";
import { salesOrdersKeys } from "./query-keys";

export function useCreateSalesOrder() {
  const queryClient = useQueryClient();

  return useMutation<SalesOrder, ApiError, CreateSalesOrderPayload>({
    mutationFn: (payload) => apiClient.post<SalesOrder>("/sales/orders", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: salesOrdersKeys.lists() });
      queryClient.invalidateQueries({ queryKey: salesOrdersKeys.summary() });
    },
  });
}
