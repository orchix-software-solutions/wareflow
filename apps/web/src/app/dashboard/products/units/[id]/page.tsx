"use client";

import { Can } from "@/components/common/can";
import { use } from "react";
import { useRouter, notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useUnit } from "@/hooks/units";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { DateTimeCell } from "@/components/common/date-time-cell";
import type { Unit } from "@/types/unit";

function DetailField({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
        {label}
      </dt>
      <dd className="mt-1 text-[14px] text-slate-900">{value}</dd>
    </div>
  );
}

function conversionPreview(unit: Unit): string | null {
  if (!unit.supportsConversion) return null;
  if (unit.isBaseUnit)
    return `"${unit.name}" is the base unit for ${unit.categoryName ?? "its category"}.`;
  if (!unit.baseUnitName) return null;
  return `1 ${unit.name} = ${unit.conversionFactor} ${unit.baseUnitName}`;
}

export default function ViewUnitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: unit, isLoading, isError } = useUnit(id);

  usePageHeader(unit?.name ?? "Unit", "Unit of measurement details.");
  useSeo(unit?.name ?? "Unit", "View details for this unit of measurement.");

  if (isError) notFound();

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          leftIcon={<ArrowLeft className="h-4 w-4" />}
          onClick={() => router.push("/dashboard/products/units")}
        >
          Back
        </Button>
        <Can permission="products.edit">
          <Button
            leftIcon={<Pencil className="h-4 w-4" />}
            onClick={() => router.push(`/dashboard/products/units/${id}/edit`)}
            disabled={!unit}
          >
            Edit Unit
          </Button>
        </Can>
      </div>

      <Card className="max-w-2xl p-6">
        <div className="flex items-center gap-2">
          <h2 className="text-[15px] font-semibold text-slate-900">Unit Information</h2>
          {unit?.isDefault && <Badge variant="success">Default</Badge>}
        </div>
        {isLoading || !unit ? (
          <p className="mt-5 text-[14px] text-slate-500">Loading unit…</p>
        ) : (
          <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <DetailField label="Unit Name" value={unit.name} />
            <DetailField
              label="Short Code"
              value={
                <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[12px] font-medium text-slate-700">
                  {unit.shortCode}
                </span>
              }
            />
            <DetailField label="Status" value={<StatusBadge status={unit.status} />} />
            <DetailField label="Created By" value={unit.createdByName ?? "—"} />
            <DetailField label="Created At" value={<DateTimeCell date={unit.createdAt} />} />
            <DetailField label="Updated At" value={<DateTimeCell date={unit.updatedAt} />} />
            <div className="sm:col-span-2">
              <DetailField label="Description" value={unit.description || "—"} />
            </div>
          </dl>
        )}
      </Card>

      {unit && (
        <Card className="max-w-2xl p-6">
          <h2 className="text-[15px] font-semibold text-slate-900">Conversion Information</h2>
          <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <DetailField label="Category" value={unit.categoryName ?? "—"} />
            <DetailField
              label="Base Unit"
              value={
                <Badge variant={unit.isBaseUnit ? "success" : "default"}>
                  {unit.isBaseUnit ? "Yes" : "No"}
                </Badge>
              }
            />
            {unit.supportsConversion && !unit.isBaseUnit && (
              <>
                <DetailField label="Converts To" value={unit.baseUnitName ?? "—"} />
                <DetailField label="Conversion Factor" value={unit.conversionFactor} />
              </>
            )}
            {conversionPreview(unit) && (
              <div className="sm:col-span-2">
                <dt className="text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
                  Preview
                </dt>
                <dd className="mt-1 inline-block rounded-lg bg-brand-50 px-4 py-2 text-[13px] font-medium text-brand-700">
                  {conversionPreview(unit)}
                </dd>
              </div>
            )}
            {!unit.supportsConversion && (
              <div className="sm:col-span-2">
                <p className="text-[13px] text-slate-500">
                  This unit does not support automatic conversion.
                </p>
              </div>
            )}
          </dl>
        </Card>
      )}
    </div>
  );
}
