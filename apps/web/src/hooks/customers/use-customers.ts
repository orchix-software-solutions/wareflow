import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { CustomerListParams, PaginatedCustomers } from "@/types/customer";
import { buildCustomerQuery, customersKeys } from "./query-keys";

export function useCustomers(params: CustomerListParams) {
  return useQuery<PaginatedCustomers, ApiError>({
    queryKey: customersKeys.list(params),
    queryFn: () =>
      apiClient.get<PaginatedCustomers>(`/sales/customers${buildCustomerQuery(params)}`),
    placeholderData: keepPreviousData,
  });
}

export function useCustomerOptions(): { label: string; value: string }[] {
  const { data } = useCustomers({ limit: 200, status: "active", sortby: "name", order: "asc" });
  return (data?.data ?? []).map((c) => ({ label: c.name, value: c.id }));
}
