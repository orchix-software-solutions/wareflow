"use client";

import { use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import { DateTimeCell } from "@/components/common/date-time-cell";
import { useStockMovementDetail } from "@/hooks/stock-movements";
import {
  MovementBadge,
  referenceHref,
  referenceTypeLabel,
} from "@/components/inventory/movement-badge";
import { cn } from "@/lib/utils";

function DetailField({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
        {label}
      </dt>
      <dd className="mt-1 text-[14px] text-slate-900">{value ?? "—"}</dd>
    </div>
  );
}

export default function StockMovementDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data, isLoading } = useStockMovementDetail(id);

  usePageHeader(data?.movementNumber ?? "Stock Movement", "Stock movement details.");
  useSeo(data?.movementNumber ?? "Stock Movement", "View details for this stock movement.");

  if (isLoading) return <FullPageSpinner />;
  if (!data) return <p className="text-[14px] text-slate-500">Stock movement not found.</p>;

  const href = data.referenceId ? referenceHref(data.referenceType, data.referenceId) : null;
  const referenceLabel = data.referenceNumber ?? data.referenceId;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          leftIcon={<ArrowLeft className="h-4 w-4" />}
          onClick={() => router.push("/dashboard/inventory/stock-movements")}
        >
          Back
        </Button>
        <h1 className="text-[17px] font-semibold text-slate-900">{data.movementNumber}</h1>
      </div>

      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Movement Information</h2>
        <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <DetailField label="Movement Number" value={data.movementNumber} />
          <DetailField label="Movement Type" value={<MovementBadge type={data.type} />} />
          <DetailField label="Date & Time" value={<DateTimeCell date={data.createdAt} />} />
          <DetailField label="User" value={data.userName} />
        </dl>
      </Card>

      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Product</h2>
        <div className="mt-5 flex items-center gap-4">
          <Avatar
            name={data.productName}
            src={data.imageUrl ?? undefined}
            size="lg"
            className="rounded-lg"
          />
          <div className="min-w-0">
            <h3 className="truncate text-[15px] font-semibold text-slate-900">
              {data.productName}
            </h3>
            <p className="mt-0.5 text-[13px] text-slate-500">
              {data.productCode ? `${data.productCode} · ` : ""}SKU: {data.sku}
            </p>
          </div>
        </div>
        <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <DetailField label="Product Code" value={data.productCode} />
          <DetailField label="SKU" value={data.sku} />
          <DetailField label="Warehouse" value={data.warehouseName} />
        </dl>
      </Card>

      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Quantity</h2>
        <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <DetailField
            label="Movement Quantity"
            value={
              <span
                className={cn(
                  "font-semibold tabular-nums",
                  data.quantity > 0
                    ? "text-[#1E7A34]"
                    : data.quantity < 0
                      ? "text-[#B91C1C]"
                      : "text-slate-900",
                )}
              >
                {data.quantity > 0 ? `+${data.quantity}` : data.quantity}
              </span>
            }
          />
          <DetailField label="Current Stock" value={String(data.currentStock)} />
        </dl>
      </Card>

      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Reference</h2>
        <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <DetailField label="Reference Type" value={referenceTypeLabel(data.referenceType)} />
          <DetailField
            label="Reference Number"
            value={
              href && referenceLabel ? (
                <Link href={href} className="font-medium text-brand-600 hover:underline">
                  {referenceLabel}
                </Link>
              ) : (
                referenceLabel
              )
            }
          />
        </dl>
      </Card>

      {data.note && (
        <Card className="p-6">
          <h2 className="text-[15px] font-semibold text-slate-900">Notes</h2>
          <p className="mt-4 text-[14px] whitespace-pre-wrap text-slate-700">{data.note}</p>
        </Card>
      )}
    </div>
  );
}
