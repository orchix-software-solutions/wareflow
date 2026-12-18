"use client";

import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { ProductWizard } from "@/components/products/products";

export default function CreateConsumablePage() {
  usePageHeader("Add Consumable", "Add a new consumable to your catalogue.", undefined, [
    { label: "Consumables", href: "/dashboard/consumables" },
    { label: "Create" },
  ]);
  useSeo("Add Consumable", "Add a new consumable to your WareFlow catalogue.");

  return <ProductWizard mode="create" itemCategory="consumable" />;
}
