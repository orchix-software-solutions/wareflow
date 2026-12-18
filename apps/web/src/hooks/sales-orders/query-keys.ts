import type { SalesOrderListParams } from "@/types/sales-order";

export const salesOrdersKeys = {
  all: ["sales-orders"] as const,
  lists: () => [...salesOrdersKeys.all, "list"] as const,
  list: (params: SalesOrderListParams) => [...salesOrdersKeys.lists(), params] as const,
  detail: (id: string) => [...salesOrdersKeys.all, "detail", id] as const,
  summary: () => [...salesOrdersKeys.all, "summary"] as const,
};

export function buildSalesOrderQuery(params: SalesOrderListParams): string {
  const sp = new URLSearchParams();
  if (params.page) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));
  if (params.search) sp.set("search", params.search);
  if (params.status) sp.set("status", params.status);
  if (params.customerId) sp.set("customerId", params.customerId);
  if (params.warehouseId) sp.set("warehouseId", params.warehouseId);
  if (params.salesPerson) sp.set("salesPerson", params.salesPerson);
  if (params.dateFrom) sp.set("dateFrom", params.dateFrom);
  if (params.dateTo) sp.set("dateTo", params.dateTo);
  if (params.sortby) sp.set("sort", params.sortby);
  if (params.order) sp.set("order", params.order);
  const q = sp.toString();
  return q ? `?${q}` : "";
}
