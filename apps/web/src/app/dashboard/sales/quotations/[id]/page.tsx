"use client";

import { Can } from "@/components/common/can";
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Pencil, Copy, Printer, Download, Send, Ban } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useCurrencyFormat } from "@/hooks/general";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DateTimeCell } from "@/components/common/date-time-cell";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { DataTable } from "@/components/common/data-table";
import type { Column } from "@/components/common/data-table";
import { toast } from "@/lib/toast";
import {
  QuotationStatusBadge,
  QuotationSendDialog,
  QuotationSummary,
} from "@/components/sales/quotations";
import {
  useQuotation,
  useDuplicateQuotation,
  useCancelQuotation,
  usePrintQuotation,
  useDownloadQuotationPdf,
} from "@/hooks/quotations";
import type { QuotationItem, QuotationStatus } from "@/types/quotation";

const TERMINAL_STATUSES: QuotationStatus[] = ["accepted", "rejected", "expired", "cancelled"];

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

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="p-6">
      <h2 className="text-[15px] font-semibold text-slate-900">{title}</h2>
      <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">{children}</dl>
    </Card>
  );
}

export default function ViewQuotationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const currency = useCurrencyFormat();
  const { data: quotation, isLoading } = useQuotation(id);

  const duplicateQuotation = useDuplicateQuotation();
  const cancelQuotation = useCancelQuotation();
  const printQuotation = usePrintQuotation();
  const downloadQuotationPdf = useDownloadQuotationPdf();

  const [sendDialogOpen, setSendDialogOpen] = useState(false);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);

  usePageHeader(
    quotation ? quotation.quotationNumber : "Quotation",
    "Quotation details.",
    undefined,
    [
      { label: "Quotations", href: "/dashboard/sales/quotations" },
      { label: quotation?.quotationNumber ?? "View" },
    ],
  );
  useSeo(quotation?.quotationNumber ?? "Quotation", "View quotation details.");

  if (isLoading) return <FullPageSpinner />;

  if (!quotation) {
    return <p className="text-[14px] text-slate-500">Quotation not found.</p>;
  }

  const isTerminal = TERMINAL_STATUSES.includes(quotation.status);
  const isDraft = quotation.status === "draft";

  const handleDuplicate = async () => {
    try {
      const created = await duplicateQuotation.mutateAsync(quotation.id);
      toast.success({
        title: "Quotation Duplicated",
        description: `A draft copy of "${quotation.quotationNumber}" has been created.`,
      });
      router.push(`/dashboard/sales/quotations/${created.id}/edit`);
    } catch (error) {
      toast.error({
        title: "Could Not Duplicate Quotation",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const handleDownloadPdf = () => {
    downloadQuotationPdf.mutate(
      { id: quotation.id, quotationNumber: quotation.quotationNumber },
      {
        onError: (error) =>
          toast.error({ title: "Could Not Download PDF", description: error.message }),
      },
    );
  };

  const handleCancel = async () => {
    try {
      await cancelQuotation.mutateAsync(quotation.id);
      toast.success({
        title: "Quotation Cancelled",
        description: `"${quotation.quotationNumber}" has been cancelled.`,
      });
      setCancelConfirmOpen(false);
    } catch (error) {
      toast.error({
        title: "Could Not Cancel Quotation",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const lineItemColumns: Column<QuotationItem>[] = [
    {
      id: "product",
      header: "Product",
      accessor: (row) => <span className="font-medium text-slate-900">{row.productName}</span>,
      minWidth: "180px",
    },
    {
      id: "sku",
      header: "SKU",
      accessor: (row) => <span className="text-slate-500">{row.sku}</span>,
      hideOnMobile: true,
      width: "120px",
    },
    {
      id: "qty",
      header: "Qty",
      accessor: (row) => <span className="text-slate-900">{row.quantity}</span>,
      align: "right",
      width: "80px",
    },
    {
      id: "unit",
      header: "Unit",
      accessor: (row) => <span className="text-slate-600">{row.unit}</span>,
      hideOnMobile: true,
      width: "80px",
    },
    {
      id: "unitprice",
      header: "Unit Price",
      accessor: (row) => <span className="text-slate-900">{currency.format(row.unitPrice)}</span>,
      align: "right",
      width: "120px",
    },
    {
      id: "discount",
      header: "Discount",
      accessor: (row) => (
        <span className="text-slate-900">{currency.format(row.discountAmount)}</span>
      ),
      align: "right",
      hideOnMobile: true,
      width: "110px",
    },
    {
      id: "tax",
      header: "Tax %",
      accessor: (row) => <span className="text-slate-900">{row.taxRate}%</span>,
      align: "right",
      hideOnMobile: true,
      width: "80px",
    },
    {
      id: "total",
      header: "Total",
      accessor: (row) => (
        <span className="font-medium text-slate-900">{currency.format(row.lineTotal)}</span>
      ),
      align: "right",
      width: "120px",
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="outline"
          leftIcon={<ArrowLeft className="h-4 w-4" />}
          onClick={() => router.push("/dashboard/sales/quotations")}
        >
          Back
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <Can permission="quotations.create">
            <Button
              variant="outline"
              leftIcon={<Copy className="h-4 w-4" />}
              isLoading={duplicateQuotation.isPending}
              onClick={handleDuplicate}
            >
              Duplicate
            </Button>
          </Can>
          <Button
            variant="outline"
            leftIcon={<Printer className="h-4 w-4" />}
            isLoading={printQuotation.isPending}
            onClick={() => printQuotation.mutate(quotation.id)}
          >
            Print PDF
          </Button>
          <Button
            variant="outline"
            leftIcon={<Download className="h-4 w-4" />}
            isLoading={downloadQuotationPdf.isPending}
            onClick={handleDownloadPdf}
          >
            Download PDF
          </Button>
          <Can permission="quotations.edit">
            <Button
              variant="outline"
              leftIcon={<Send className="h-4 w-4" />}
              disabled={isTerminal}
              onClick={() => setSendDialogOpen(true)}
            >
              Send
            </Button>
          </Can>
          {!isTerminal && (
            <Can permission="quotations.edit">
              <Button
                variant="outline"
                leftIcon={<Ban className="h-4 w-4" />}
                onClick={() => setCancelConfirmOpen(true)}
              >
                Cancel
              </Button>
            </Can>
          )}
          <Can permission="quotations.edit">
            <Button
              leftIcon={<Pencil className="h-4 w-4" />}
              disabled={!isDraft}
              onClick={() => router.push(`/dashboard/sales/quotations/${id}/edit`)}
            >
              Edit
            </Button>
          </Can>
        </div>
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[17px] font-semibold text-slate-900">
              {quotation.quotationNumber}
            </h2>
            <p className="mt-0.5 text-[13px] text-slate-500">{quotation.customerName}</p>
          </div>
          <QuotationStatusBadge status={quotation.status} />
        </div>
      </Card>

      <Section title="Quotation Information">
        <DetailField label="Customer" value={quotation.customerName} />
        {quotation.salesPersonName && (
          <DetailField label="Sales Person" value={quotation.salesPersonName} />
        )}
        <DetailField
          label="Issue Date"
          value={<DateTimeCell date={quotation.issueDate} showTime={false} />}
        />
        <DetailField
          label="Expiry Date"
          value={
            quotation.expiryDate ? (
              <DateTimeCell date={quotation.expiryDate} showTime={false} />
            ) : (
              "—"
            )
          }
        />
        {quotation.reference && <DetailField label="Reference" value={quotation.reference} />}
        <DetailField label="Status" value={<QuotationStatusBadge status={quotation.status} />} />
      </Section>

      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Line Items</h2>
        <div className="mt-5">
          <DataTable<QuotationItem>
            columns={lineItemColumns}
            data={quotation.items}
            getRowId={(row) => row.id}
            density="compact"
          />
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Summary</h2>
        <div className="mt-5">
          <QuotationSummary
            subtotal={quotation.subtotal}
            discountAmount={quotation.discountAmount}
            taxAmount={quotation.taxAmount}
            total={quotation.total}
          />
        </div>
      </Card>

      {quotation.notes && (
        <Card className="p-6">
          <h2 className="text-[15px] font-semibold text-slate-900">Notes</h2>
          <p className="mt-3 whitespace-pre-wrap text-[14px] text-slate-700">{quotation.notes}</p>
        </Card>
      )}

      {quotation.termsAndConditions && (
        <Card className="p-6">
          <h2 className="text-[15px] font-semibold text-slate-900">Terms & Conditions</h2>
          <p className="mt-3 whitespace-pre-wrap text-[14px] text-slate-700">
            {quotation.termsAndConditions}
          </p>
        </Card>
      )}

      <QuotationSendDialog
        open={sendDialogOpen}
        onOpenChange={setSendDialogOpen}
        quotation={quotation}
      />

      <ConfirmDialog
        open={cancelConfirmOpen}
        onOpenChange={setCancelConfirmOpen}
        title="Cancel Quotation"
        description={`Are you sure you want to cancel "${quotation.quotationNumber}"?`}
        warning="Cancelled quotations can no longer be edited or sent."
        variant="destructive"
        confirmLabel="Cancel Quotation"
        loading={cancelQuotation.isPending}
        onConfirm={handleCancel}
      />
    </div>
  );
}
