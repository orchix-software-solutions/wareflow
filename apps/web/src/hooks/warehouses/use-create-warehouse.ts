import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Warehouse, CreateWarehousePayload } from "@/types/warehouse";
import { warehousesKeys } from "./query-keys";
import { idConfigKeys } from "@/hooks/id-configurations";

export function useCreateWarehouse() {
  const queryClient = useQueryClient();

  return useMutation<Warehouse, ApiError, CreateWarehousePayload>({
    mutationFn: (payload) => apiClient.post<Warehouse>("/warehouses", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: warehousesKeys.all });
      queryClient.invalidateQueries({ queryKey: idConfigKeys.detail("warehouses") });
    },
  });
}
