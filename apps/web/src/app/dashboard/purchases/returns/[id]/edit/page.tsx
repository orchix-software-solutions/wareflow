"use client";

import { use } from "react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import { PurchaseReturnForm } from "@/components/purchases/purchase-returns";
import { usePurchaseReturn } from "@/hooks/purchase-returns";

export default function EditPurchaseReturnPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: purchaseReturn, isLoading } = usePurchaseReturn(id);

  usePageHeader(
    purchaseReturn ? `Edit — ${purchaseReturn.returnNumber}` : "Edit Purchase Return",
    "Update the details of this purchase return.",
    undefined,
    [{ label: "Purchase Returns", href: "/dashboard/purchases/returns" }, { label: "Edit" }],
  );
  useSeo("Edit Purchase Return", "Update the details of this purchase return.");

  if (isLoading) return <FullPageSpinner />;

  if (!purchaseReturn) {
    return <p className="text-[14px] text-slate-500">Purchase return not found.</p>;
  }

  return <PurchaseReturnForm mode="edit" purchaseReturn={purchaseReturn} />;
}
