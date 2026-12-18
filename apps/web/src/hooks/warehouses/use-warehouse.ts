import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Warehouse } from "@/types/warehouse";
import { warehousesKeys } from "./query-keys";

export function useWarehouse(id: string | undefined) {
  return useQuery<Warehouse, ApiError>({
    queryKey: warehousesKeys.detail(id ?? ""),
    queryFn: () => apiClient.get<Warehouse>(`/warehouses/${id}`),
    enabled: Boolean(id),
  });
}
