import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Quotation, SendQuotationEmailPayload } from "@/types/quotation";
import { quotationsKeys } from "./query-keys";

export function useSendQuotationEmail(id: string) {
  const queryClient = useQueryClient();

  return useMutation<Quotation, ApiError, SendQuotationEmailPayload>({
    mutationFn: (payload) =>
      apiClient.post<Quotation>(`/sales/quotations/${id}/send-email`, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(quotationsKeys.detail(id), data);
      queryClient.invalidateQueries({ queryKey: quotationsKeys.lists() });
    },
  });
}
