"use client";

import { use } from "react";
import { useGoodsReceipt } from "@/hooks/goods-received";
import { GoodsReceiptForm } from "@/components/purchases/goods-received";
import { usePageHeader } from "@/hooks/use-page-header";
import { FullPageSpinner } from "@/components/common/full-page-spinner";

export default function EditGoodsReceivedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: gr, isLoading } = useGoodsReceipt(id);
  usePageHeader("Edit Goods Receipt", "Update goods receipt details.");
  if (isLoading) return <FullPageSpinner />;
  if (!gr) return <div>Not found</div>;
  return <GoodsReceiptForm initialData={gr} />;
}
