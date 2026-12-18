"use client";

import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { QuotationForm } from "@/components/sales/quotations";

export default function CreateQuotationPage() {
  usePageHeader("New Quotation", "Create a professional customer quotation.");
  useSeo("New Quotation", "Create a professional customer quotation.");
  return <QuotationForm mode="create" />;
}
