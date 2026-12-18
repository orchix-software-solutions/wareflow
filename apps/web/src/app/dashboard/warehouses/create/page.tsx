"use client";

import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { WarehouseForm } from "@/components/warehouses";

export default function CreateWarehousePage() {
  usePageHeader("Create Warehouse", "Add a new storage location.");
  useSeo("Create Warehouse", "Add a new warehouse to manage inventory storage.");

  return (
    <div className="flex flex-col gap-5">
      <WarehouseForm mode="create" />
    </div>
  );
}
