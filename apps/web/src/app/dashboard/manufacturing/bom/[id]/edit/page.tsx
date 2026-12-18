"use client";

import { use } from "react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useBom } from "@/hooks/bom";
import { BomForm } from "@/components/manufacturing/bom";
import { FullPageSpinner } from "@/components/common/full-page-spinner";

export default function EditBomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: bom, isLoading } = useBom(id);

  usePageHeader("Edit Bill of Materials", "Update the BOM details and components.");
  useSeo("Edit BOM", "Update the Bill of Materials for a finished good product.");

  if (isLoading) return <FullPageSpinner />;

  return (
    <div className="flex flex-col gap-5">
      <BomForm mode="edit" bomId={id} defaultValues={bom} />
    </div>
  );
}
