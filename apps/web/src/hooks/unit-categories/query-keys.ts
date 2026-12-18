import type { UnitCategoryListParams } from "@/types/unit-category";

export const unitCategoriesKeys = {
  all: ["unit-categories"] as const,
  lists: () => [...unitCategoriesKeys.all, "list"] as const,
  list: (params: UnitCategoryListParams) => [...unitCategoriesKeys.lists(), params] as const,
  options: () => [...unitCategoriesKeys.all, "options"] as const,
  detail: (id: string) => [...unitCategoriesKeys.all, "detail", id] as const,
};

export function buildUnitCategoryQuery(params: UnitCategoryListParams): string {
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
