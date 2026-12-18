"use client";

import { GoodsReceiptForm } from "@/components/purchases/goods-received";
import { usePageHeader } from "@/hooks/use-page-header";

export default function CreateGoodsReceivedPage() {
  usePageHeader("New Goods Receipt", "Record goods received against a purchase order.");
  return <GoodsReceiptForm />;
}
