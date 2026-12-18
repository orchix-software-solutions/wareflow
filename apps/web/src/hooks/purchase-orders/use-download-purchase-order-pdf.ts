import { useMutation, type UseMutationResult } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";

interface DownloadPurchaseOrderPdfVars {
  id: string;
  poNumber: string;
}

/** Fetches a purchase order's PDF as a blob and triggers a browser download named after its PO number. */
export function useDownloadPurchaseOrderPdf(): UseMutationResult<
  void,
  ApiError,
  DownloadPurchaseOrderPdfVars
> {
  return useMutation<void, ApiError, DownloadPurchaseOrderPdfVars>({
    mutationFn: async ({ id, poNumber }) => {
      const blob = await apiClient.getBlob(`/purchases/purchase-orders/${id}/pdf`);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${poNumber}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    },
  });
}
