"use client";

import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { CustomerForm } from "@/components/sales/customers";

export default function CreateCustomerPage() {
  usePageHeader("New Customer", "Add a new customer record.");
  useSeo("New Customer", "Add a new customer.");
  return <CustomerForm mode="create" />;
}
