"use client";

import { use } from "react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import { SupplierForm } from "@/components/suppliers/supplier-form";
import { useSupplier } from "@/hooks/suppliers";

export default function EditSupplierPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: supplier, isLoading } = useSupplier(id);

  usePageHeader(`Edit ${supplier?.name ?? "Supplier"}`, "Update supplier details.");
  useSeo(`Edit ${supplier?.name ?? "Supplier"}`, "Update supplier details.");

  if (isLoading) return <FullPageSpinner />;

  if (!supplier) return <div className="p-6 text-slate-500">Supplier not found.</div>;

  return (
    <div className="flex flex-col gap-5">
      <SupplierForm
        mode="edit"
        supplierId={id}
        supplierCode={supplier.code ?? undefined}
        existingDocuments={supplier.documents}
        defaultValues={{
          name: supplier.name,
          contactPerson: supplier.contactPerson ?? "",
          email: supplier.email ?? "",
          phone: supplier.phone ?? "",
          website: supplier.website ?? "",
          taxId: supplier.taxId ?? "",
          paymentTerms: supplier.paymentTerms,
          addressLine1: supplier.addressLine1 ?? "",
          addressLine2: supplier.addressLine2 ?? "",
          city: supplier.city ?? "",
          state: supplier.state ?? "",
          country: supplier.country ?? "",
          postalCode: supplier.postalCode ?? "",
          notes: supplier.notes ?? "",
          isActive: supplier.status === "active",
        }}
      />
    </div>
  );
}
