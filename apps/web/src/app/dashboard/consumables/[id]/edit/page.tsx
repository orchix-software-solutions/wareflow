"use client";

import { use } from "react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import { ProductWizard } from "@/components/products/products";
import { useProduct } from "@/hooks/products";

export default function EditConsumablePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: product, isLoading } = useProduct(id);

  usePageHeader(
    product ? `Edit — ${product.name}` : "Edit Consumable",
    "Update the details for this consumable.",
    undefined,
    [{ label: "Consumables", href: "/dashboard/consumables" }, { label: "Edit" }],
  );
  useSeo("Edit Consumable", "Update the details for this consumable.");

  if (isLoading) return <FullPageSpinner />;
  if (!product) return <p className="text-[14px] text-slate-500">Consumable not found.</p>;

  return (
    <ProductWizard
      mode="edit"
      productId={product.id}
      defaultProduct={product}
      itemCategory="consumable"
    />
  );
}
