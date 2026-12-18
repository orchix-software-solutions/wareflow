"use client";

import { use } from "react";
import { notFound } from "next/navigation";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useUnitCategory } from "@/hooks/unit-categories";
import { UnitCategoryForm } from "@/components/products/unit-categories";

export default function EditUnitCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: category, isLoading, isError } = useUnitCategory(id);

  usePageHeader("Edit Unit Category", "Manage this unit category's information.");
  useSeo("Edit Unit Category", "Update this unit category.");

  if (isError) notFound();

  if (isLoading || !category) {
    return <p className="text-[14px] text-slate-500">Loading category…</p>;
  }

  return (
    <div className="flex flex-col gap-5">
      <UnitCategoryForm
        mode="edit"
        categoryId={category.id}
        categoryCode={category.code}
        defaultValues={{
          name: category.name,
          description: category.description ?? "",
          status: category.status,
        }}
      />
    </div>
  );
}
