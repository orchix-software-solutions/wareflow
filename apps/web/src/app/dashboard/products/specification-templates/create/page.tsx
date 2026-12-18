"use client";

import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { SpecificationTemplateForm } from "@/components/products/specification-templates";

export default function CreateSpecificationTemplatePage() {
  usePageHeader("Create Specification Template", "Define a reusable specification template.");
  useSeo("Create Specification Template", "Define a reusable specification template for products.");

  return (
    <div className="flex flex-col gap-5">
      <SpecificationTemplateForm mode="create" />
    </div>
  );
}
