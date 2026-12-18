import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { PaginatedQuotations, QuotationListParams } from "@/types/quotation";
import { buildQuotationQuery, quotationsKeys } from "./query-keys";

export function useQuotations(params: QuotationListParams) {
  return useQuery<PaginatedQuotations, ApiError>({
    queryKey: quotationsKeys.list(params),
    queryFn: () =>
      apiClient.get<PaginatedQuotations>(`/sales/quotations${buildQuotationQuery(params)}`),
    placeholderData: keepPreviousData,
  });
}
