"use client";

import { use } from "react";
import { useQuotation } from "@/hooks/quotations";
import { QuotationForm } from "@/components/sales/quotations";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { FullPageSpinner } from "@/components/common/full-page-spinner";

export default function EditQuotationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: quotation, isLoading } = useQuotation(id);
  usePageHeader("Edit Quotation", "Update quotation details.");
  useSeo("Edit Quotation", "Update quotation details.");
  if (isLoading) return <FullPageSpinner />;
  if (!quotation) return <div className="p-8 text-slate-500">Quotation not found.</div>;
  return <QuotationForm mode="edit" quotation={quotation} />;
}
