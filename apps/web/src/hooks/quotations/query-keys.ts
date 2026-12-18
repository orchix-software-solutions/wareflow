import type { QuotationListParams } from "@/types/quotation";

export const quotationsKeys = {
  all: ["quotations"] as const,
  lists: () => [...quotationsKeys.all, "list"] as const,
  list: (params: QuotationListParams) => [...quotationsKeys.lists(), params] as const,
  detail: (id: string) => [...quotationsKeys.all, "detail", id] as const,
};

export function buildQuotationQuery(params: QuotationListParams): string {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.search) searchParams.set("search", params.search);
  if (params.status) searchParams.set("status", params.status);
  if (params.customerId) searchParams.set("customerId", params.customerId);
  if (params.salesPersonId) searchParams.set("salesPersonId", params.salesPersonId);
  if (params.dateFrom) searchParams.set("dateFrom", params.dateFrom);
  if (params.dateTo) searchParams.set("dateTo", params.dateTo);
  if (params.sortby) searchParams.set("sort", params.sortby);
  if (params.order) searchParams.set("order", params.order);
  const query = searchParams.toString();
  return query ? `?${query}` : "";
}
