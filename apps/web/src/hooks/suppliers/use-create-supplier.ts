import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Supplier, CreateSupplierPayload } from "@/types/supplier";
import { suppliersKeys } from "./query-keys";
import { idConfigKeys } from "@/hooks/id-configurations";

export function useCreateSupplier() {
  const queryClient = useQueryClient();

  return useMutation<Supplier, ApiError, CreateSupplierPayload>({
    mutationFn: (payload) => apiClient.post<Supplier>("/purchases/suppliers", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: suppliersKeys.all });
      queryClient.invalidateQueries({ queryKey: idConfigKeys.detail("suppliers") });
    },
  });
}
