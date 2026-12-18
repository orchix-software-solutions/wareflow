"use client";

import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { ProductWizard } from "@/components/products/products";

export default function CreateRawMaterialPage() {
  usePageHeader("Add Raw Material", "Add a new raw material to your catalogue.", undefined, [
    { label: "Raw Materials", href: "/dashboard/raw-materials" },
    { label: "Create" },
  ]);
  useSeo("Add Raw Material", "Add a new raw material to your WareFlow catalogue.");

  return <ProductWizard mode="create" itemCategory="raw_material" layout="single-page" />;
}
