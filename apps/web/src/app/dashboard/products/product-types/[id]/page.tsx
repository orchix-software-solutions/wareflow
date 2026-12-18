"use client";

import { Can } from "@/components/common/can";
import { use } from "react";
import { useRouter, notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useProductType } from "@/hooks/product-types";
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

export default function ViewProductTypePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: productType, isLoading, isError } = useProductType(id);

  usePageHeader(productType?.name ?? "Product Type", "Product type details.");
  useSeo(productType?.name ?? "Product Type", "View details for this product type.");

  if (isError) notFound();

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          leftIcon={<ArrowLeft className="h-4 w-4" />}
          onClick={() => router.push("/dashboard/products/product-types")}
        >
          Back
        </Button>
        <Can permission="products.edit">
          <Button
            leftIcon={<Pencil className="h-4 w-4" />}
            onClick={() => router.push(`/dashboard/products/product-types/${id}/edit`)}
            disabled={!productType}
          >
            Edit Product Type
          </Button>
        </Can>
      </div>

      <Card className="max-w-2xl p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Product Type Information</h2>
        {isLoading || !productType ? (
          <p className="mt-5 text-[14px] text-slate-500">Loading product type…</p>
        ) : (
          <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <DetailField label="Name" value={productType.name} />
            <DetailField label="Status" value={<StatusBadge status={productType.status} />} />
            <DetailField label="Products Count" value={productType.productsCount} />
            <DetailField label="Created At" value={<DateTimeCell date={productType.createdAt} />} />
            <DetailField label="Updated At" value={<DateTimeCell date={productType.updatedAt} />} />
            <div className="sm:col-span-2">
              <DetailField label="Description" value={productType.description || "—"} />
            </div>
          </dl>
        )}
      </Card>
    </div>
  );
}
