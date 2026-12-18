import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { ProductType } from "@/types/product-type";
import { productTypesKeys } from "./query-keys";

export function useProductType(id: string | undefined) {
  return useQuery<ProductType, ApiError>({
    queryKey: productTypesKeys.detail(id ?? ""),
    queryFn: () => apiClient.get<ProductType>(`/products/product-types/${id}`),
    enabled: Boolean(id),
  });
}
