"use client";

import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { PurchaseOrderForm } from "@/components/purchases/purchase-orders";

export default function CreatePurchaseOrderPage() {
  usePageHeader(
    "Create Purchase Order",
    "Draft a new procurement order for a supplier.",
    undefined,
    [
      { label: "Purchase Orders", href: "/dashboard/purchases/purchase-orders" },
      { label: "Create" },
    ],
  );
  useSeo("Create Purchase Order", "Draft a new procurement order for a supplier.");

  return <PurchaseOrderForm mode="create" />;
}
