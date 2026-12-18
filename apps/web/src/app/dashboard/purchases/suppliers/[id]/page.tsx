"use client";

import { Can } from "@/components/common/can";
import { use } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Pencil, ExternalLink, Download } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { DateTimeCell } from "@/components/common/date-time-cell";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import { useSupplier } from "@/hooks/suppliers";

const PAYMENT_TERMS_MAP: Record<string, string> = {
  due_on_receipt: "Due on Receipt",
  net_15: "Net 15",
  net_30: "Net 30",
  net_45: "Net 45",
  net_60: "Net 60",
};

const PLACEHOLDER_PURCHASES = [
  {
    po: "PO-20260701-001",
    date: "Jul 1, 2026",
    warehouse: "Main Warehouse",
    amount: "$4,200.00",
    status: "delivered",
  },
  {
    po: "PO-20260615-008",
    date: "Jun 15, 2026",
    warehouse: "East Wing",
    amount: "$1,850.00",
    status: "pending",
  },
  {
    po: "PO-20260530-003",
    date: "May 30, 2026",
    warehouse: "Main Warehouse",
    amount: "$9,400.00",
    status: "delivered",
  },
];

function DetailField({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
        {label}
      </dt>
      <dd className="mt-1 text-[14px] text-slate-900">{value}</dd>
    </div>
  );
}

function PurchaseStatusBadge({ status }: { status: string }) {
  const styles =
    status === "delivered"
      ? "bg-emerald-50 text-emerald-700"
      : status === "pending"
        ? "bg-amber-50 text-amber-700"
        : "bg-slate-100 text-slate-600";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[12px] font-medium capitalize ${styles}`}
    >
      {status}
    </span>
  );
}

export default function ViewSupplierPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();

  const { data: supplier, isLoading } = useSupplier(id);

  usePageHeader(supplier?.name ?? "Supplier", "Supplier details and purchase history.");
  useSeo(supplier?.name ?? "Supplier", "Supplier details and purchase history.");

  if (isLoading) return <FullPageSpinner />;

  if (!supplier) {
    return <div className="p-6 text-slate-500">Supplier not found.</div>;
  }

  const paymentTermLabel = PAYMENT_TERMS_MAP[supplier.paymentTerms] ?? supplier.paymentTerms;

  const addressParts = [
    supplier.addressLine1,
    supplier.addressLine2,
    [supplier.city, supplier.state, supplier.postalCode].filter(Boolean).join(", "),
    supplier.country,
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          leftIcon={<ArrowLeft className="h-4 w-4" />}
          onClick={() => router.push("/dashboard/purchases/suppliers")}
        >
          Back
        </Button>
        <Can permission="suppliers.edit">
          <Button
            leftIcon={<Pencil className="h-4 w-4" />}
            onClick={() => router.push(`/dashboard/purchases/suppliers/${id}/edit`)}
          >
            Edit Supplier
          </Button>
        </Can>
      </div>

      <Card className="max-w-4xl p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Supplier Information</h2>
        <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <DetailField
            label="Supplier ID"
            value={<span className="font-medium text-brand-700">{supplier.code ?? "—"}</span>}
          />
          <DetailField label="Supplier Name" value={supplier.name} />
          <DetailField label="Contact Person" value={supplier.contactPerson ?? "—"} />
          <DetailField
            label="Email"
            value={
              supplier.email ? (
                <a href={`mailto:${supplier.email}`} className="text-brand-600 hover:underline">
                  {supplier.email}
                </a>
              ) : (
                "—"
              )
            }
          />
          <DetailField
            label="Phone"
            value={
              supplier.phone ? (
                <a href={`tel:${supplier.phone}`} className="text-brand-600 hover:underline">
                  {supplier.phone}
                </a>
              ) : (
                "—"
              )
            }
          />
          <DetailField
            label="Website"
            value={
              supplier.website ? (
                <a
                  href={supplier.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-brand-600 hover:underline"
                >
                  {supplier.website.replace(/^https?:\/\//, "")}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                "—"
              )
            }
          />
          <DetailField label="Status" value={<StatusBadge status={supplier.status} />} />
          <DetailField
            label="Member Since"
            value={<DateTimeCell date={supplier.createdAt} showTime={false} />}
          />
        </dl>
      </Card>

      <Card className="max-w-4xl p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Business Information</h2>
        <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <DetailField label="Tax ID / GST Number" value={supplier.taxId ?? "—"} />
          <DetailField label="Payment Terms" value={paymentTermLabel} />
        </dl>
      </Card>

      <Card className="max-w-4xl p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Address</h2>
        <div className="mt-5 text-[14px] text-slate-900">
          {addressParts.length > 0 ? (
            <address className="not-italic leading-6">
              {addressParts.map((line, i) => (
                <span key={i}>
                  {line}
                  {i < addressParts.length - 1 && <br />}
                </span>
              ))}
            </address>
          ) : (
            <span className="text-slate-500">—</span>
          )}
        </div>
      </Card>

      <Card className="max-w-4xl p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Documents</h2>
        <p className="mt-1 text-[13px] text-slate-500">Uploaded documents for this supplier.</p>
        {supplier.documents.length === 0 ? (
          <p className="mt-4 text-[13px] text-slate-500">No documents uploaded.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-[14px]">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="pb-2 text-left text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
                    File Name
                  </th>
                  <th className="pb-2 text-left text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
                    Uploaded At
                  </th>
                  <th className="pb-2 text-left text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {supplier.documents.map((doc) => (
                  <tr key={doc.id} className="border-b border-slate-100">
                    <td className="py-3 text-slate-900">{doc.fileName}</td>
                    <td className="py-3 text-slate-600">
                      <DateTimeCell date={doc.createdAt} showTime={false} />
                    </td>
                    <td className="py-3">
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<Download className="h-3.5 w-3.5" />}
                        onClick={() => window.open(doc.url, "_blank")}
                      >
                        Download
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="max-w-4xl p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Notes</h2>
        <p className={`mt-3 text-[14px] ${supplier.notes ? "text-slate-900" : "text-slate-500"}`}>
          {supplier.notes ?? "No internal notes added."}
        </p>
      </Card>

      <Card className="max-w-4xl p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Purchase History</h2>
        <p className="mt-1 text-[13px] text-slate-500">
          Recent purchase orders from this supplier.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-[14px]">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="pb-2 text-left text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
                  Purchase Order
                </th>
                <th className="pb-2 text-left text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
                  Date
                </th>
                <th className="pb-2 text-left text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
                  Warehouse
                </th>
                <th className="pb-2 text-left text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
                  Total Amount
                </th>
                <th className="pb-2 text-left text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {PLACEHOLDER_PURCHASES.map((row) => (
                <tr key={row.po} className="border-b border-slate-100">
                  <td className="py-3 font-medium text-slate-900">{row.po}</td>
                  <td className="py-3 text-slate-600">{row.date}</td>
                  <td className="py-3 text-slate-600">{row.warehouse}</td>
                  <td className="py-3 text-slate-900">{row.amount}</td>
                  <td className="py-3">
                    <PurchaseStatusBadge status={row.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-[12px] text-slate-400">
          Purchase history will populate once purchase orders are linked.
        </p>
      </Card>
    </div>
  );
}
