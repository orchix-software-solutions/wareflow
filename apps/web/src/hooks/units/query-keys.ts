import type { UnitListParams } from "@/types/unit";

export const unitsKeys = {
  all: ["units"] as const,
  lists: () => [...unitsKeys.all, "list"] as const,
  list: (params: UnitListParams) => [...unitsKeys.lists(), params] as const,
  options: () => [...unitsKeys.all, "options"] as const,
  detail: (id: string) => [...unitsKeys.all, "detail", id] as const,
};

export function buildUnitQuery(params: UnitListParams): string {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.search) searchParams.set("search", params.search);
  if (params.status) searchParams.set("status", params.status);
  if (params.categoryId) searchParams.set("categoryId", params.categoryId);
  if (params.sortby) searchParams.set("sort", params.sortby);
  if (params.order) searchParams.set("order", params.order);
  const query = searchParams.toString();
  return query ? `?${query}` : "";
}
