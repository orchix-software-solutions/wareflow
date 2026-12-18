"use client";

import { use } from "react";
import { useCustomer } from "@/hooks/customers";
import { CustomerForm } from "@/components/sales/customers";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { FullPageSpinner } from "@/components/common/full-page-spinner";

export default function EditCustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: customer, isLoading } = useCustomer(id);
  usePageHeader("Edit Customer", "Update customer details.");
  useSeo("Edit Customer", "Update customer details.");
  if (isLoading) return <FullPageSpinner />;
  if (!customer) return <div className="p-8 text-slate-500">Customer not found.</div>;
  return <CustomerForm mode="edit" customer={customer} />;
}
