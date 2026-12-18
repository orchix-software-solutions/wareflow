"use client";

import { use } from "react";
import { notFound } from "next/navigation";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useSpecificationTemplate } from "@/hooks/specification-templates";
import {
  SpecificationTemplateForm,
  toFieldDrafts,
} from "@/components/products/specification-templates";

export default function EditSpecificationTemplatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: template, isLoading, isError } = useSpecificationTemplate(id);

  usePageHeader("Edit Specification Template", "Update this specification template.");
  useSeo("Edit Specification Template", "Update this specification template.");

  if (isError) notFound();

  if (isLoading || !template) {
    return <p className="text-[14px] text-slate-500">Loading template…</p>;
  }

  return (
    <div className="flex flex-col gap-5">
      <SpecificationTemplateForm
        mode="edit"
        templateId={template.id}
        defaultValues={{
          name: template.name,
          description: template.description ?? "",
          itemCategory: template.itemCategory ?? "",
          status: template.status,
        }}
        defaultFields={toFieldDrafts(template.fields)}
      />
    </div>
  );
}
