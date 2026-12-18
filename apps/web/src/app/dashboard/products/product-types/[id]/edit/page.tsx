"use client";

import { use } from "react";
import { notFound } from "next/navigation";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useProductType } from "@/hooks/product-types";
import { ProductTypeForm } from "@/components/products/product-types";

export default function EditProductTypePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: productType, isLoading, isError } = useProductType(id);

  usePageHeader("Edit Product Type", "Manage your product type information.");
  useSeo("Edit Product Type", "Update this product type.");

  if (isError) notFound();

  if (isLoading || !productType) {
    return <p className="text-[14px] text-slate-500">Loading product type…</p>;
  }

  return (
    <div className="flex flex-col gap-5">
      <ProductTypeForm
        mode="edit"
        productTypeId={productType.id}
        productTypeCode={productType.code}
        defaultValues={{
          name: productType.name,
          description: productType.description ?? "",
          status: productType.status,
        }}
        defaultFieldConfig={productType.fieldConfig}
      />
    </div>
  );
}
