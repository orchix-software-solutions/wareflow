import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Customer, UpdateCustomerPayload } from "@/types/customer";
import { customersKeys } from "./query-keys";

export function useUpdateCustomer(id: string) {
  const queryClient = useQueryClient();

  return useMutation<Customer, ApiError, UpdateCustomerPayload>({
    mutationFn: (payload) => apiClient.patch<Customer>(`/sales/customers/${id}`, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(customersKeys.detail(id), data);
      queryClient.invalidateQueries({ queryKey: customersKeys.lists() });
    },
  });
}
