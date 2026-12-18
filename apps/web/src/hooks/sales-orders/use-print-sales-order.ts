import { useMutation, type UseMutationResult } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";

export function fetchSalesOrderPrintHtml(id: string): Promise<string> {
  return apiClient.getText(`/sales/orders/${id}/print`);
}

export function usePrintSalesOrder(): UseMutationResult<void, ApiError, string> {
  return useMutation<void, ApiError, string>({
    mutationFn: (id) =>
      new Promise((resolve, reject) => {
        fetchSalesOrderPrintHtml(id)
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

interface DownloadSalesOrderPdfVars {
  id: string;
  soNumber: string;
}

export function useDownloadSalesOrderPdf(): UseMutationResult<
  void,
  ApiError,
  DownloadSalesOrderPdfVars
> {
  return useMutation<void, ApiError, DownloadSalesOrderPdfVars>({
    mutationFn: async ({ id, soNumber }) => {
      const blob = await apiClient.getBlob(`/sales/orders/${id}/pdf`);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${soNumber}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    },
  });
}
