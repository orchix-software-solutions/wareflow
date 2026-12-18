import type { BomListParams } from "@/types/bom";

export const bomKeys = {
  all: ["bom"] as const,
  lists: () => [...bomKeys.all, "list"] as const,
  list: (params: BomListParams) => [...bomKeys.lists(), params] as const,
  detail: (id: string) => [...bomKeys.all, "detail", id] as const,
};

export function buildBomQuery(params: BomListParams): string {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.search) searchParams.set("search", params.search);
  if (params.status) searchParams.set("status", params.status);
  if (params.finishedGoodProductId)
    searchParams.set("finishedGoodProductId", params.finishedGoodProductId);
  if (params.sortby) searchParams.set("sort", params.sortby);
  if (params.order) searchParams.set("order", params.order);
  const query = searchParams.toString();
  return query ? `?${query}` : "";
}
