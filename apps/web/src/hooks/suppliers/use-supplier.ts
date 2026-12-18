import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Supplier } from "@/types/supplier";
import { suppliersKeys } from "./query-keys";

export function useSupplier(id: string | undefined) {
  return useQuery<Supplier, ApiError>({
    queryKey: suppliersKeys.detail(id ?? ""),
    queryFn: () => apiClient.get<Supplier>(`/purchases/suppliers/${id}`),
    enabled: Boolean(id),
  });
}
