"use client";

import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { SupplierForm } from "@/components/suppliers/supplier-form";

export default function CreateSupplierPage() {
  usePageHeader("Add Supplier", "Create a new supplier record.");
  useSeo("Add Supplier", "Create a new supplier record.");

  return (
    <div className="flex flex-col gap-5">
      <SupplierForm mode="create" />
    </div>
  );
}
