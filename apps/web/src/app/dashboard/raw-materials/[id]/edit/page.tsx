"use client";

import { use } from "react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import { ProductWizard } from "@/components/products/products";
import { useProduct } from "@/hooks/products";

export default function EditRawMaterialPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: product, isLoading } = useProduct(id);

  usePageHeader(
    product ? `Edit — ${product.name}` : "Edit Raw Material",
    "Update the details for this raw material.",
    undefined,
    [{ label: "Raw Materials", href: "/dashboard/raw-materials" }, { label: "Edit" }],
  );
  useSeo("Edit Raw Material", "Update the details for this raw material.");

  if (isLoading) return <FullPageSpinner />;
  if (!product) return <p className="text-[14px] text-slate-500">Raw Material not found.</p>;

  return (
    <ProductWizard
      mode="edit"
      productId={product.id}
      defaultProduct={product}
      itemCategory="raw_material"
      layout="single-page"
    />
  );
}
