import type { SupplierListParams } from "@/types/supplier";

export const suppliersKeys = {
  all: ["suppliers"] as const,
  lists: () => [...suppliersKeys.all, "list"] as const,
  list: (params: SupplierListParams) => [...suppliersKeys.lists(), params] as const,
  detail: (id: string) => [...suppliersKeys.all, "detail", id] as const,
};

export function buildSupplierQuery(params: SupplierListParams): string {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.search) searchParams.set("search", params.search);
  if (params.status) searchParams.set("status", params.status);
  if (params.paymentTerms) searchParams.set("paymentTerms", params.paymentTerms);
  if (params.sortby) searchParams.set("sort", params.sortby);
  if (params.order) searchParams.set("order", params.order);
  const query = searchParams.toString();
  return query ? `?${query}` : "";
}
