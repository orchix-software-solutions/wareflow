"use client";

import { use } from "react";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import { useSalesOrder } from "@/hooks/sales-orders";
import { SalesOrderForm } from "@/components/sales/sales-orders";

export default function EditSalesOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: salesOrder, isLoading } = useSalesOrder(id);
  if (isLoading) return <FullPageSpinner />;
  if (!salesOrder) return <p className="text-[14px] text-slate-500">Sales order not found.</p>;
  return <SalesOrderForm mode="edit" salesOrder={salesOrder} />;
}
