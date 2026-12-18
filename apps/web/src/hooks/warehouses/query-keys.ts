import type { WarehouseListParams } from "@/types/warehouse";

export const warehousesKeys = {
  all: ["warehouses"] as const,
  lists: () => [...warehousesKeys.all, "list"] as const,
  list: (params: WarehouseListParams) => [...warehousesKeys.lists(), params] as const,
  detail: (id: string) => [...warehousesKeys.all, "detail", id] as const,
};

export function buildWarehouseQuery(params: WarehouseListParams): string {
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
