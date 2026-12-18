import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Quotation, SendQuotationWhatsAppPayload } from "@/types/quotation";
import { quotationsKeys } from "./query-keys";

export function useSendQuotationWhatsApp(id: string) {
  const queryClient = useQueryClient();

  return useMutation<Quotation, ApiError, SendQuotationWhatsAppPayload>({
    mutationFn: (payload) =>
      apiClient.post<Quotation>(`/sales/quotations/${id}/send-whatsapp`, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(quotationsKeys.detail(id), data);
      queryClient.invalidateQueries({ queryKey: quotationsKeys.lists() });
    },
  });
}
