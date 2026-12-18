"use client";

import { Can } from "@/components/common/can";
import { use } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { DateTimeCell } from "@/components/common/date-time-cell";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import { useWarehouse } from "@/hooks/warehouses";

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

export default function ViewWarehousePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: warehouse, isLoading } = useWarehouse(id);

  usePageHeader(warehouse?.name ?? "Warehouse", "Warehouse details.");
  useSeo(warehouse?.name ?? "Warehouse", "View details for this warehouse.");

  if (isLoading) return <FullPageSpinner />;

  if (!warehouse) {
    return <div className="p-6 text-slate-500">Warehouse not found.</div>;
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          leftIcon={<ArrowLeft className="h-4 w-4" />}
          onClick={() => router.push("/dashboard/warehouses")}
        >
          Back
        </Button>
        <Can permission="warehouses.edit">
          <Button
            leftIcon={<Pencil className="h-4 w-4" />}
            onClick={() => router.push(`/dashboard/warehouses/${id}/edit`)}
          >
            Edit Warehouse
          </Button>
        </Can>
      </div>

      <Card className="max-w-2xl p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Warehouse Information</h2>

        <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <DetailField label="Warehouse Name" value={warehouse.name} />
          <DetailField
            label="Warehouse ID"
            value={
              warehouse.code ? (
                <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[12px] font-medium text-slate-700">
                  {warehouse.code}
                </span>
              ) : (
                "—"
              )
            }
          />
          <DetailField label="Contact Person" value={warehouse.contactPerson || "—"} />
          <DetailField label="Email" value={warehouse.email || "—"} />
          <DetailField label="Phone" value={warehouse.phone || "—"} />
          <DetailField label="Status" value={<StatusBadge status={warehouse.status} />} />
        </dl>

        <dl className="mt-6 grid grid-cols-1 gap-5 border-t border-slate-100 pt-6 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <DetailField label="Address Line 1" value={warehouse.addressLine1 || "—"} />
          </div>
          <div className="sm:col-span-2">
            <DetailField label="Address Line 2" value={warehouse.addressLine2 || "—"} />
          </div>
          <DetailField label="City" value={warehouse.city || "—"} />
          <DetailField label="State / Province" value={warehouse.state || "—"} />
          <DetailField label="Country" value={warehouse.country || "—"} />
          <DetailField label="Postal Code" value={warehouse.postalCode || "—"} />
        </dl>

        <dl className="mt-6 grid grid-cols-1 gap-5 border-t border-slate-100 pt-6 sm:grid-cols-2">
          <DetailField label="Total Products" value={String(warehouse.productsCount)} />
          <DetailField label="Total Stock" value={String(warehouse.totalStock)} />
          <DetailField label="Created At" value={<DateTimeCell date={warehouse.createdAt} />} />
          <DetailField label="Updated At" value={<DateTimeCell date={warehouse.updatedAt} />} />
        </dl>
      </Card>
    </div>
  );
}
