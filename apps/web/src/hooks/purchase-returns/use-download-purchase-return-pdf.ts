import { useMutation, type UseMutationResult } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";

interface DownloadPurchaseReturnPdfVars {
  id: string;
  returnNumber: string;
}

/** Fetches a purchase return's PDF as a blob and triggers a browser download named after its return number. */
export function useDownloadPurchaseReturnPdf(): UseMutationResult<
  void,
  ApiError,
  DownloadPurchaseReturnPdfVars
> {
  return useMutation<void, ApiError, DownloadPurchaseReturnPdfVars>({
    mutationFn: async ({ id, returnNumber }) => {
      const blob = await apiClient.getBlob(`/purchases/returns/${id}/pdf`);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${returnNumber}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    },
  });
}
