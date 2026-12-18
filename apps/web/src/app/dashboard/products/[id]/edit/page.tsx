"use client";

import { use } from "react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import { ProductWizard } from "@/components/products/products";
import { useProduct } from "@/hooks/products";

export default function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: product, isLoading } = useProduct(id);

  usePageHeader(
    product ? `Edit — ${product.name}` : "Edit Product",
    "Update the details for this product.",
    undefined,
    [{ label: "Products", href: "/dashboard/products" }, { label: "Edit" }],
  );
  useSeo("Edit Product", "Update the details for this product.");

  if (isLoading) return <FullPageSpinner />;
  if (!product) return <p className="text-[14px] text-slate-500">Product not found.</p>;

  return <ProductWizard mode="edit" productId={product.id} defaultProduct={product} />;
}
