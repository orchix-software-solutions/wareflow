import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { PaginatedSuppliers, SupplierListParams } from "@/types/supplier";
import { buildSupplierQuery, suppliersKeys } from "./query-keys";

export function useSuppliers(params: SupplierListParams) {
  return useQuery<PaginatedSuppliers, ApiError>({
    queryKey: suppliersKeys.list(params),
    queryFn: () =>
      apiClient.get<PaginatedSuppliers>(`/purchases/suppliers${buildSupplierQuery(params)}`),
    placeholderData: keepPreviousData,
  });
}
