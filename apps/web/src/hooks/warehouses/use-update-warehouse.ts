import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Warehouse, UpdateWarehousePayload } from "@/types/warehouse";
import { warehousesKeys } from "./query-keys";

export function useUpdateWarehouse(id: string) {
  const queryClient = useQueryClient();

  return useMutation<Warehouse, ApiError, UpdateWarehousePayload>({
    mutationFn: (payload) => apiClient.patch<Warehouse>(`/warehouses/${id}`, payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: warehousesKeys.all });
      queryClient.setQueryData(warehousesKeys.detail(id), data);
    },
  });
}
