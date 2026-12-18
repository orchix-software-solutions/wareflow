import type { SpecificationTemplateListParams } from "@/types/specification-template";

export const specificationTemplatesKeys = {
  all: ["specification-templates"] as const,
  lists: () => [...specificationTemplatesKeys.all, "list"] as const,
  list: (params: SpecificationTemplateListParams) =>
    [...specificationTemplatesKeys.lists(), params] as const,
  options: () => [...specificationTemplatesKeys.all, "options"] as const,
  detail: (id: string) => [...specificationTemplatesKeys.all, "detail", id] as const,
};

export function buildSpecificationTemplateQuery(params: SpecificationTemplateListParams): string {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.search) searchParams.set("search", params.search);
  if (params.status) searchParams.set("status", params.status);
  if (params.itemCategory) searchParams.set("itemCategory", params.itemCategory);
  if (params.sortby) searchParams.set("sort", params.sortby);
  if (params.order) searchParams.set("order", params.order);
  const query = searchParams.toString();
  return query ? `?${query}` : "";
}
