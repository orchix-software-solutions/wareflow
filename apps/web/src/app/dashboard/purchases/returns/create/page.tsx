"use client";

import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { PurchaseReturnForm } from "@/components/purchases/purchase-returns";

export default function CreatePurchaseReturnPage() {
  usePageHeader(
    "Create Purchase Return",
    "Return previously received goods back to a supplier.",
    undefined,
    [{ label: "Purchase Returns", href: "/dashboard/purchases/returns" }, { label: "Create" }],
  );
  useSeo("Create Purchase Return", "Return previously received goods back to a supplier.");

  return <PurchaseReturnForm mode="create" />;
}
