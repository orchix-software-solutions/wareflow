import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Quotation, UpdateQuotationPayload } from "@/types/quotation";
import { quotationsKeys } from "./query-keys";

export function useUpdateQuotation(id: string) {
  const queryClient = useQueryClient();

  return useMutation<Quotation, ApiError, UpdateQuotationPayload>({
    mutationFn: (payload) => apiClient.patch<Quotation>(`/sales/quotations/${id}`, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(quotationsKeys.detail(id), data);
      queryClient.invalidateQueries({ queryKey: quotationsKeys.lists() });
    },
  });
}
