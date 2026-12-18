import type { CustomerListParams } from "@/types/customer";

export const customersKeys = {
  all: ["customers"] as const,
  lists: () => [...customersKeys.all, "list"] as const,
  list: (params: CustomerListParams) => [...customersKeys.lists(), params] as const,
  detail: (id: string) => [...customersKeys.all, "detail", id] as const,
};

export function buildCustomerQuery(params: CustomerListParams): string {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.search) searchParams.set("search", params.search);
  if (params.status) searchParams.set("status", params.status);
  if (params.sortby) searchParams.set("sort", params.sortby);
  if (params.order) searchParams.set("order", params.order);
  const query = searchParams.toString();
  return query ? `?${query}` : "";
}
