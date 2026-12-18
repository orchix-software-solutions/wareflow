import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { ProductTypeListParams, PaginatedProductTypes } from "@/types/product-type";
import { buildProductTypeQuery, productTypesKeys } from "./query-keys";

export function useProductTypes(params: ProductTypeListParams) {
  return useQuery<PaginatedProductTypes, ApiError>({
    queryKey: productTypesKeys.list(params),
    queryFn: () =>
      apiClient.get<PaginatedProductTypes>(
        `/products/product-types${buildProductTypeQuery(params)}`,
      ),
    placeholderData: keepPreviousData,
  });
}
