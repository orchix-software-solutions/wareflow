import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { PaginatedProducts, ProductListParams } from "@/types/product";
import { buildProductQuery, productsKeys } from "./query-keys";

export function useProducts(params: ProductListParams) {
  return useQuery<PaginatedProducts, ApiError>({
    queryKey: productsKeys.list(params),
    queryFn: () => apiClient.get<PaginatedProducts>(`/products${buildProductQuery(params)}`),
    placeholderData: keepPreviousData,
  });
}
