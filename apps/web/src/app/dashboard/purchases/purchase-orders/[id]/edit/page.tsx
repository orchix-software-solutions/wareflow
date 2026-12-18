"use client";

import { use } from "react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import { PurchaseOrderForm } from "@/components/purchases/purchase-orders";
import { usePurchaseOrder } from "@/hooks/purchase-orders";

export default function EditPurchaseOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: purchaseOrder, isLoading } = usePurchaseOrder(id);

  usePageHeader(
    purchaseOrder ? `Edit — ${purchaseOrder.poNumber}` : "Edit Purchase Order",
    "Update the details of this purchase order.",
    undefined,
    [{ label: "Purchase Orders", href: "/dashboard/purchases/purchase-orders" }, { label: "Edit" }],
  );
  useSeo("Edit Purchase Order", "Update the details of this purchase order.");

  if (isLoading) return <FullPageSpinner />;

  if (!purchaseOrder) {
    return <p className="text-[14px] text-slate-500">Purchase order not found.</p>;
  }

  return <PurchaseOrderForm mode="edit" purchaseOrder={purchaseOrder} />;
}
