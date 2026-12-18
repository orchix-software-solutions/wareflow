import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Product } from "@/types/product";
import { productsKeys } from "./query-keys";

export function useProduct(id: string | undefined) {
  return useQuery<Product, ApiError>({
    queryKey: productsKeys.detail(id ?? ""),
    queryFn: () => apiClient.get<Product>(`/products/${id}`),
    enabled: Boolean(id),
  });
}
