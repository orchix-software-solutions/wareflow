"use client";

import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { ProductWizard } from "@/components/products/products";

export default function CreateFinishedGoodPage() {
  usePageHeader("Add Finished Good", "Add a new finished good to your catalogue.", undefined, [
    { label: "Finished Goods", href: "/dashboard/finished-goods" },
    { label: "Create" },
  ]);
  useSeo("Add Finished Good", "Add a new finished good to your WareFlow catalogue.");

  return <ProductWizard mode="create" itemCategory="finished_good" />;
}
