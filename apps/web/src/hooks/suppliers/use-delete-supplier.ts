import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import { suppliersKeys } from "./query-keys";

export function useDeleteSupplier() {
  const queryClient = useQueryClient();

  return useMutation<null, ApiError, string>({
    mutationFn: (id) => apiClient.delete<null>(`/purchases/suppliers/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: suppliersKeys.all });
    },
  });
}
