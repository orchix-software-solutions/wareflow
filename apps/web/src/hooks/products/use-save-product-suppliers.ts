import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import { productsKeys } from "./query-keys";

interface SupplierRow {
  supplierId: string;
  productCode?: string | null;
  purchaseUnitId?: string | null;
  leadTimeDays?: number;
  moq?: number;
  isPreferred?: boolean;
  defaultPrice?: number;
}

export function useSaveProductSuppliers(productId: string) {
  const qc = useQueryClient();
  return useMutation<unknown, ApiError, SupplierRow[]>({
    mutationFn: (suppliers) => apiClient.put(`/products/${productId}/suppliers`, { suppliers }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: productsKeys.detail(productId) });
    },
  });
}
