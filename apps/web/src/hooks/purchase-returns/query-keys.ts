import type { PurchaseReturnListParams } from "@/types/purchase-return";

export const purchaseReturnsKeys = {
  all: ["purchase-returns"] as const,
  lists: () => [...purchaseReturnsKeys.all, "list"] as const,
  list: (params: PurchaseReturnListParams) => [...purchaseReturnsKeys.lists(), params] as const,
  detail: (id: string) => [...purchaseReturnsKeys.all, "detail", id] as const,
  returnableQuantity: (purchaseOrderItemId: string) =>
    [...purchaseReturnsKeys.all, "returnable-quantity", purchaseOrderItemId] as const,
};

export function buildPurchaseReturnQuery(params: PurchaseReturnListParams): string {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.search) searchParams.set("search", params.search);
  if (params.status) searchParams.set("status", params.status);
  if (params.supplierId) searchParams.set("supplierId", params.supplierId);
  if (params.warehouseId) searchParams.set("warehouseId", params.warehouseId);
  if (params.dateFrom) searchParams.set("dateFrom", params.dateFrom);
  if (params.dateTo) searchParams.set("dateTo", params.dateTo);
  if (params.sortby) searchParams.set("sort", params.sortby);
  if (params.order) searchParams.set("order", params.order);
  const query = searchParams.toString();
  return query ? `?${query}` : "";
}
