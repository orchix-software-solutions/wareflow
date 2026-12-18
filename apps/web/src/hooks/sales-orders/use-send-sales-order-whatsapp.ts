import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { SalesOrder, SendSalesOrderWhatsAppPayload } from "@/types/sales-order";
import { salesOrdersKeys } from "./query-keys";

export function useSendSalesOrderWhatsApp(id: string) {
  const queryClient = useQueryClient();

  return useMutation<SalesOrder, ApiError, SendSalesOrderWhatsAppPayload>({
    mutationFn: (payload) =>
      apiClient.post<SalesOrder>(`/sales/orders/${id}/send-whatsapp`, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(salesOrdersKeys.detail(id), data);
      queryClient.invalidateQueries({ queryKey: salesOrdersKeys.lists() });
    },
  });
}
