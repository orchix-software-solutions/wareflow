"use client";

import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { UnitForm } from "@/components/products/units";

export default function CreateUnitPage() {
  usePageHeader("Create Unit", "Define a new unit of measurement for your products.");
  useSeo("Create Unit", "Define a new unit of measurement for your products.");

  return (
    <div className="flex flex-col gap-5">
      <UnitForm mode="create" />
    </div>
  );
}
