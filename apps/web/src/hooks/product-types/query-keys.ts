import type { ProductTypeListParams } from "@/types/product-type";

export const productTypesKeys = {
  all: ["product-types"] as const,
  lists: () => [...productTypesKeys.all, "list"] as const,
  list: (params: ProductTypeListParams) => [...productTypesKeys.lists(), params] as const,
  options: () => [...productTypesKeys.all, "options"] as const,
  detail: (id: string) => [...productTypesKeys.all, "detail", id] as const,
};

export function buildProductTypeQuery(params: ProductTypeListParams): string {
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
