"use client";

import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { BomForm } from "@/components/manufacturing/bom";

export default function CreateBomPage() {
  usePageHeader("Create Bill of Materials", "Define a new BOM for a finished good.");
  useSeo("Create BOM", "Define a new Bill of Materials for a finished good product.");

  return (
    <div className="flex flex-col gap-5">
      <BomForm mode="create" />
    </div>
  );
}
