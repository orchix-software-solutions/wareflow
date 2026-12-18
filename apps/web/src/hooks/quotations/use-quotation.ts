import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Quotation } from "@/types/quotation";
import { quotationsKeys } from "./query-keys";

export function fetchQuotation(id: string): Promise<Quotation> {
  return apiClient.get<Quotation>(`/sales/quotations/${id}`);
}

export async function fetchQuotationPrintHtml(id: string): Promise<string> {
  return apiClient.get<string>(`/sales/quotations/${id}/print`);
}

export function useQuotation(id: string | undefined) {
  return useQuery<Quotation, ApiError>({
    queryKey: quotationsKeys.detail(id ?? ""),
    queryFn: () => fetchQuotation(id as string),
    enabled: Boolean(id),
  });
}
