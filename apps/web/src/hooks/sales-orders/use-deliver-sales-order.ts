import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { SalesOrder } from "@/types/sales-order";
import { inventoryKeys } from "@/hooks/inventory/query-keys";
import { stockMovementsKeys } from "@/hooks/stock-movements/query-keys";
import { salesOrdersKeys } from "./query-keys";

/** Ships everything still outstanding (the API also accepts per-line quantities). */
export function useDeliverSalesOrder() {
  const queryClient = useQueryClient();

  return useMutation<SalesOrder, ApiError, string>({
    mutationFn: (id) => apiClient.post<SalesOrder>(`/sales/orders/${id}/deliver`, {}),
    onSuccess: (data) => {
      queryClient.setQueryData(salesOrdersKeys.detail(data.id), data);
      queryClient.invalidateQueries({ queryKey: salesOrdersKeys.lists() });
      queryClient.invalidateQueries({ queryKey: salesOrdersKeys.summary() });
      queryClient.invalidateQueries({ queryKey: inventoryKeys.all });
      queryClient.invalidateQueries({ queryKey: stockMovementsKeys.all });
    },
  });
}
