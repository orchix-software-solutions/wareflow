import { useMutation, type UseMutationResult } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import { fetchQuotationPrintHtml } from "./use-quotation";

export function usePrintQuotation(): UseMutationResult<void, ApiError, string> {
  return useMutation<void, ApiError, string>({
    mutationFn: async (id) => {
      const html = await fetchQuotationPrintHtml(id);
      const printHtml = html.replace(
        "</body>",
        `<script>window.addEventListener("load",function(){window.print();})</script></body>`,
      );
      const win = window.open("", "_blank");
      if (!win) return;
      win.document.write(printHtml);
      win.document.close();
    },
  });
}

interface DownloadQuotationPdfVars {
  id: string;
  quotationNumber: string;
}

export function useDownloadQuotationPdf(): UseMutationResult<
  void,
  ApiError,
  DownloadQuotationPdfVars
> {
  return useMutation<void, ApiError, DownloadQuotationPdfVars>({
    mutationFn: async ({ id, quotationNumber }) => {
      const blob = await apiClient.getBlob(`/sales/quotations/${id}/pdf`);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${quotationNumber}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    },
  });
}
