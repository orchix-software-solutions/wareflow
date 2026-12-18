import { useMutation, type UseMutationResult } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { PurchaseOrder } from "@/types/purchase-order";

/** Fetches the print-friendly HTML for a purchase order. Not JSON, so it bypasses the typed hooks above. */
export function fetchPurchaseOrderPrintHtml(id: string): Promise<string> {
  return apiClient.getText(`/purchases/purchase-orders/${id}/print`);
}

/** Injects HTML into a hidden iframe in the current page and triggers the browser print dialog. */
export function printHtmlInPage(html: string): void {
  const iframe = document.createElement("iframe");
  iframe.style.cssText =
    "position:fixed;top:0;left:0;width:0;height:0;border:none;visibility:hidden;";
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument ?? iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  iframe.onload = () => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => document.body.removeChild(iframe), 500);
  };
}

/** @deprecated Use printHtmlInPage instead. Kept for any external callers. */
export function openHtmlInWindow(win: Window | null, html: string): void {
  if (!win) return;
  printHtmlInPage(html);
}

/** Updates a purchase order's status to "sent" — used after Save & Share. */
export function markPurchaseOrderSent(id: string): Promise<PurchaseOrder> {
  return apiClient.put<PurchaseOrder>(`/purchases/purchase-orders/${id}`, { status: "sent" });
}

/** Fetches print HTML for a purchase order and prints it in the current tab. */
export function usePrintPurchaseOrder(): UseMutationResult<void, ApiError, string> {
  return useMutation<void, ApiError, string>({
    mutationFn: async (id) => {
      const html = await fetchPurchaseOrderPrintHtml(id);
      printHtmlInPage(html);
    },
  });
}
