"use client";

import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { ProductTypeForm } from "@/components/products/product-types";

export default function CreateProductTypePage() {
  usePageHeader("Create Product Type", "Define a new product type classification.");
  useSeo("Create Product Type", "Define a new product type classification.");

  return (
    <div className="flex flex-col gap-5">
      <ProductTypeForm mode="create" />
    </div>
  );
}
