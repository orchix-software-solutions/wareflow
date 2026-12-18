import { useMutation, type UseMutationResult } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import { printHtmlInPage } from "@/hooks/purchase-orders/use-print-purchase-order";

/** Fetches the print-friendly HTML for a purchase return. Not JSON, so it bypasses the typed hooks above. */
export function fetchPurchaseReturnPrintHtml(id: string): Promise<string> {
  return apiClient.getText(`/purchases/returns/${id}/print`);
}

/** Fetches print HTML for a purchase return and prints it in the current tab. */
export function usePrintPurchaseReturn(): UseMutationResult<void, ApiError, string> {
  return useMutation<void, ApiError, string>({
    mutationFn: async (id) => {
      const html = await fetchPurchaseReturnPrintHtml(id);
      printHtmlInPage(html);
    },
  });
}
