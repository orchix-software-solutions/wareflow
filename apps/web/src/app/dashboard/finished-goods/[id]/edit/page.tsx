"use client";

import { use } from "react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import { ProductWizard } from "@/components/products/products";
import { useProduct } from "@/hooks/products";

export default function EditFinishedGoodPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: product, isLoading } = useProduct(id);

  usePageHeader(
    product ? `Edit — ${product.name}` : "Edit Finished Good",
    "Update the details for this finished good.",
    undefined,
    [{ label: "Finished Goods", href: "/dashboard/finished-goods" }, { label: "Edit" }],
  );
  useSeo("Edit Finished Good", "Update the details for this finished good.");

  if (isLoading) return <FullPageSpinner />;
  if (!product) return <p className="text-[14px] text-slate-500">Finished Good not found.</p>;

  return (
    <ProductWizard
      mode="edit"
      productId={product.id}
      defaultProduct={product}
      itemCategory="finished_good"
    />
  );
}
