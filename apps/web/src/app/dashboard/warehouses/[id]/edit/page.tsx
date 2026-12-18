"use client";

import { use } from "react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import { WarehouseForm } from "@/components/warehouses";
import { useWarehouse } from "@/hooks/warehouses";

export default function EditWarehousePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: warehouse, isLoading } = useWarehouse(id);

  usePageHeader("Edit Warehouse", "Update the details and address for this warehouse.");
  useSeo("Edit Warehouse", "Update the details and address for this warehouse.");

  if (isLoading) return <FullPageSpinner />;

  if (!warehouse) return <div className="p-6 text-slate-500">Warehouse not found.</div>;

  return (
    <div className="flex flex-col gap-5">
      <WarehouseForm
        mode="edit"
        warehouseId={warehouse.id}
        warehouseCode={warehouse.code ?? undefined}
        defaultValues={{
          name: warehouse.name,
          contactPerson: warehouse.contactPerson ?? "",
          email: warehouse.email ?? "",
          phone: warehouse.phone ?? "",
          status: warehouse.status,
          addressLine1: warehouse.addressLine1 ?? "",
          addressLine2: warehouse.addressLine2 ?? "",
          city: warehouse.city ?? "",
          state: warehouse.state ?? "",
          country: warehouse.country ?? "",
          postalCode: warehouse.postalCode ?? "",
        }}
      />
    </div>
  );
}
