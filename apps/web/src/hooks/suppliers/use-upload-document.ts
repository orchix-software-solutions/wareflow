import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { SupplierDocument } from "@/types/supplier";
import { suppliersKeys } from "./query-keys";

export function useUploadDocument(supplierId: string) {
  const queryClient = useQueryClient();

  return useMutation<SupplierDocument, ApiError, File>({
    mutationFn: (file) => {
      const form = new FormData();
      form.append("file", file);
      return apiClient.postForm<SupplierDocument>(
        `/purchases/suppliers/${supplierId}/documents`,
        form,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: suppliersKeys.detail(supplierId) });
    },
  });
}
