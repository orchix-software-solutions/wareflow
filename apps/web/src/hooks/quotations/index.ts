export { quotationsKeys, buildQuotationQuery } from "./query-keys";
export { useQuotations } from "./use-quotations";
export { useQuotation, fetchQuotation, fetchQuotationPrintHtml } from "./use-quotation";
export { useCreateQuotation } from "./use-create-quotation";
export { useUpdateQuotation } from "./use-update-quotation";
export { useDuplicateQuotation } from "./use-duplicate-quotation";
export { useCancelQuotation } from "./use-cancel-quotation";
export { useDeleteQuotation } from "./use-delete-quotation";
export { usePrintQuotation, useDownloadQuotationPdf } from "./use-print-quotation";
export { useSendQuotationEmail } from "./use-send-quotation-email";
export { useSendQuotationWhatsApp } from "./use-send-quotation-whatsapp";

import { apiClient } from "@/services/api-client";
import type { Quotation } from "@/types/quotation";

export function markQuotationSent(id: string): Promise<Quotation> {
  return apiClient.post<Quotation>(`/sales/quotations/${id}/mark-sent`);
}
