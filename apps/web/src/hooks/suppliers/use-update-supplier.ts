import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Supplier, UpdateSupplierPayload } from "@/types/supplier";
import { suppliersKeys } from "./query-keys";

export function useUpdateSupplier(id: string) {
  const queryClient = useQueryClient();

  return useMutation<Supplier, ApiError, UpdateSupplierPayload>({
    mutationFn: (payload) => apiClient.patch<Supplier>(`/purchases/suppliers/${id}`, payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: suppliersKeys.all });
      queryClient.setQueryData(suppliersKeys.detail(id), data);
    },
  });
}
