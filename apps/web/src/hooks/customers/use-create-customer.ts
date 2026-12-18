import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { CreateCustomerPayload, Customer } from "@/types/customer";
import { customersKeys } from "./query-keys";

export function useCreateCustomer() {
  const queryClient = useQueryClient();

  return useMutation<Customer, ApiError, CreateCustomerPayload>({
    mutationFn: (payload) => apiClient.post<Customer>("/sales/customers", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: customersKeys.all });
    },
  });
}
