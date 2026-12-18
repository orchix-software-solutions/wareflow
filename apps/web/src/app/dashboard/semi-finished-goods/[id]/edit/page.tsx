"use client";

import { use } from "react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import { ProductWizard } from "@/components/products/products";
import { useProduct } from "@/hooks/products";

export default function EditSemiFinishedGoodPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: product, isLoading } = useProduct(id);

  usePageHeader(
    product ? `Edit — ${product.name}` : "Edit Semi-Finished Good",
    "Update the details for this semi-finished good.",
    undefined,
    [{ label: "Semi-Finished Goods", href: "/dashboard/semi-finished-goods" }, { label: "Edit" }],
  );
  useSeo("Edit Semi-Finished Good", "Update the details for this semi-finished good.");

  if (isLoading) return <FullPageSpinner />;
  if (!product) return <p className="text-[14px] text-slate-500">Semi-Finished Good not found.</p>;

  return (
    <ProductWizard
      mode="edit"
      productId={product.id}
      defaultProduct={product}
      itemCategory="semi_finished_good"
    />
  );
}
