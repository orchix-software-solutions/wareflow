import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { PaginatedWarehouses, WarehouseListParams } from "@/types/warehouse";
import { buildWarehouseQuery, warehousesKeys } from "./query-keys";

export function useWarehouses(params: WarehouseListParams) {
  return useQuery<PaginatedWarehouses, ApiError>({
    queryKey: warehousesKeys.list(params),
    queryFn: () => apiClient.get<PaginatedWarehouses>(`/warehouses${buildWarehouseQuery(params)}`),
    placeholderData: keepPreviousData,
  });
}
