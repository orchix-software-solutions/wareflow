"use client";

import { use } from "react";
import { notFound } from "next/navigation";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useUnit } from "@/hooks/units";
import { UnitForm } from "@/components/products/units";

export default function EditUnitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: unit, isLoading, isError } = useUnit(id);

  usePageHeader("Edit Unit", "Manage your unit of measurement information.");
  useSeo("Edit Unit", "Update this unit of measurement.");

  if (isError) notFound();

  if (isLoading || !unit) {
    return <p className="text-[14px] text-slate-500">Loading unit…</p>;
  }

  return (
    <div className="flex flex-col gap-5">
      <UnitForm
        mode="edit"
        unitId={unit.id}
        defaultValues={{
          name: unit.name,
          shortCode: unit.shortCode,
          description: unit.description ?? "",
          isDefault: unit.isDefault,
          status: unit.status,
          categoryId: unit.categoryId ?? "",
          supportsConversion: unit.supportsConversion,
          isBaseUnit: unit.isBaseUnit,
          baseUnitId: unit.baseUnitId ?? "",
          conversionFactor: unit.supportsConversion ? String(unit.conversionFactor) : "",
        }}
      />
    </div>
  );
}
