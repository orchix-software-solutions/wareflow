"use client";

import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { ProductWizard } from "@/components/products/products";

export default function CreateSemiFinishedGoodPage() {
  usePageHeader(
    "Add Semi-Finished Good",
    "Add a new semi-finished good to your catalogue.",
    undefined,
    [{ label: "Semi-Finished Goods", href: "/dashboard/semi-finished-goods" }, { label: "Create" }],
  );
  useSeo("Add Semi-Finished Good", "Add a new semi-finished good to your WareFlow catalogue.");

  return <ProductWizard mode="create" itemCategory="semi_finished_good" />;
}
