import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Quotation } from "@/types/quotation";
import { quotationsKeys } from "./query-keys";

export function useCancelQuotation() {
  const queryClient = useQueryClient();

  return useMutation<Quotation, ApiError, string>({
    mutationFn: (id) => apiClient.post<Quotation>(`/sales/quotations/${id}/cancel`, {}),
    onSuccess: (data) => {
      queryClient.setQueryData(quotationsKeys.detail(data.id), data);
      queryClient.invalidateQueries({ queryKey: quotationsKeys.lists() });
    },
  });
}
