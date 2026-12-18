import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { PaginatedWarehouses, Warehouse } from "@/types/warehouse";
import { warehousesKeys } from "./query-keys";

const OPTIONS_PARAMS = {
  limit: 100,
  status: "active" as const,
  sortby: "name",
  order: "asc" as const,
};

/**
 * Warehouse list for dropdowns. Returns `{ data }` (Warehouse[]) so callers
 * like product-form can do `const { data: warehouses = [] } = useWarehouseOptions()`.
 */
export function useWarehouseOptions() {
  return useQuery<PaginatedWarehouses, ApiError, Warehouse[]>({
    queryKey: warehousesKeys.list(OPTIONS_PARAMS),
    queryFn: () =>
      apiClient.get<PaginatedWarehouses>("/warehouses?limit=100&status=active&sort=name&order=asc"),
    select: (res) => res.data,
  });
}
