import { useMutation } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { ProductStockDetail } from "@/types/inventory";

/** Exact barcode/SKU lookup, used by the header scanner. */
export function useScanLookup() {
  return useMutation<ProductStockDetail, ApiError, string>({
    mutationFn: (code) =>
      apiClient.get<ProductStockDetail>(`/inventory/scan/${encodeURIComponent(code)}`),
  });
}
