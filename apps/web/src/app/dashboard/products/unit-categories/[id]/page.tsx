"use client";

import { Can } from "@/components/common/can";
import { use } from "react";
import { useRouter, notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useUnitCategory } from "@/hooks/unit-categories";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { DateTimeCell } from "@/components/common/date-time-cell";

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

export default function ViewUnitCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: category, isLoading, isError } = useUnitCategory(id);

  usePageHeader(category?.name ?? "Unit Category", "Unit category details.");
  useSeo(category?.name ?? "Unit Category", "View details for this unit category.");

  if (isError) notFound();

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          leftIcon={<ArrowLeft className="h-4 w-4" />}
          onClick={() => router.push("/dashboard/products/unit-categories")}
        >
          Back
        </Button>
        <Can permission="products.edit">
          <Button
            leftIcon={<Pencil className="h-4 w-4" />}
            onClick={() => router.push(`/dashboard/products/unit-categories/${id}/edit`)}
            disabled={!category}
          >
            Edit Category
          </Button>
        </Can>
      </div>

      <Card className="max-w-2xl p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Unit Category Information</h2>
        {isLoading || !category ? (
          <p className="mt-5 text-[14px] text-slate-500">Loading category…</p>
        ) : (
          <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <DetailField label="Category Name" value={category.name} />
            <DetailField label="Status" value={<StatusBadge status={category.status} />} />
            <DetailField label="Units Count" value={category.unitsCount} />
            <DetailField label="Created At" value={<DateTimeCell date={category.createdAt} />} />
            <DetailField label="Updated At" value={<DateTimeCell date={category.updatedAt} />} />
            <div className="sm:col-span-2">
              <DetailField label="Description" value={category.description || "—"} />
            </div>
          </dl>
        )}
      </Card>
    </div>
  );
}
