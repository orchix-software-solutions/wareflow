import type { ProductListParams } from "@/types/product";

export const productsKeys = {
  all: ["products"] as const,
  lists: () => [...productsKeys.all, "list"] as const,
  list: (params: ProductListParams) => [...productsKeys.lists(), params] as const,
  detail: (id: string) => [...productsKeys.all, "detail", id] as const,
};

export function buildProductQuery(params: ProductListParams): string {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.search) searchParams.set("search", params.search);
  if (params.status) searchParams.set("status", params.status);
  if (params.warehouseId) searchParams.set("warehouseId", params.warehouseId);
  if (params.productTypeId) searchParams.set("productTypeId", params.productTypeId);
  if (params.itemCategory) searchParams.set("itemCategory", params.itemCategory);
  if (params.sortby) searchParams.set("sort", params.sortby);
  if (params.order) searchParams.set("order", params.order);
  const query = searchParams.toString();
  return query ? `?${query}` : "";
}
