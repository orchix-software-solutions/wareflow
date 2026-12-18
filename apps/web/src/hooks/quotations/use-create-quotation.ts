import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { CreateQuotationPayload, Quotation } from "@/types/quotation";
import { quotationsKeys } from "./query-keys";

export function useCreateQuotation() {
  const queryClient = useQueryClient();

  return useMutation<Quotation, ApiError, CreateQuotationPayload>({
    mutationFn: (payload) => apiClient.post<Quotation>("/sales/quotations", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: quotationsKeys.all });
    },
  });
}
