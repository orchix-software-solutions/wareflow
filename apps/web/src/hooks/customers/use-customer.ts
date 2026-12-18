import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Customer } from "@/types/customer";
import { customersKeys } from "./query-keys";

export function fetchCustomer(id: string): Promise<Customer> {
  return apiClient.get<Customer>(`/sales/customers/${id}`);
}

export function useCustomer(id: string | undefined) {
  return useQuery<Customer, ApiError>({
    queryKey: customersKeys.detail(id ?? ""),
    queryFn: () => fetchCustomer(id as string),
    enabled: Boolean(id),
  });
}
