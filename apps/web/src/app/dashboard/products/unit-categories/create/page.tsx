"use client";

import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { UnitCategoryForm } from "@/components/products/unit-categories";

export default function CreateUnitCategoryPage() {
  usePageHeader("Create Unit Category", "Define a new unit category, e.g. Length or Weight.");
  useSeo("Create Unit Category", "Define a new unit category.");

  return (
    <div className="flex flex-col gap-5">
      <UnitCategoryForm mode="create" />
    </div>
  );
}
