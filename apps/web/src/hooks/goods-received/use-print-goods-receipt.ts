import { useMutation, type UseMutationResult } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";

export function fetchGoodsReceiptPrintHtml(id: string): Promise<string> {
  return apiClient.getText(`/purchases/goods-receipts/${id}/print`);
}

export function usePrintGoodsReceipt(): UseMutationResult<void, ApiError, string> {
  return useMutation<void, ApiError, string>({
    mutationFn: (id) =>
      new Promise((resolve, reject) => {
        fetchGoodsReceiptPrintHtml(id)
          .then((html) => {
            const iframe = document.createElement("iframe");
            iframe.style.cssText =
              "position:fixed;top:0;left:0;width:0;height:0;border:none;visibility:hidden;";
            document.body.appendChild(iframe);

            const doc = iframe.contentDocument ?? iframe.contentWindow?.document;
            if (!doc) {
              document.body.removeChild(iframe);
              resolve();
              return;
            }

            doc.open();
            doc.write(html);
            doc.close();

            iframe.onload = () => {
              iframe.contentWindow?.focus();
              iframe.contentWindow?.print();
              setTimeout(() => {
                document.body.removeChild(iframe);
                resolve();
              }, 500);
            };
          })
          .catch(reject);
      }),
  });
}

interface DownloadGoodsReceiptPdfVars {
  id: string;
  grNumber: string;
}

export function useDownloadGoodsReceiptPdf(): UseMutationResult<
  void,
  ApiError,
  DownloadGoodsReceiptPdfVars
> {
  return useMutation<void, ApiError, DownloadGoodsReceiptPdfVars>({
    mutationFn: async ({ id, grNumber }) => {
      const blob = await apiClient.getBlob(`/purchases/goods-receipts/${id}/pdf`);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${grNumber}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    },
  });
}
