"use client";

import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { ProductWizard } from "@/components/products/products";

export default function CreateProductPage() {
  usePageHeader("Create Product", "Add a new product to your catalogue.", undefined, [
    { label: "Products", href: "/dashboard/products" },
    { label: "Create" },
  ]);
  useSeo("Create Product", "Add a new product to your WareFlow catalogue.");

  return <ProductWizard mode="create" />;
}
