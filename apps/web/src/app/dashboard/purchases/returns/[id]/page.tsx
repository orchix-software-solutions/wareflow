"use client";

import { Can } from "@/components/common/can";
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Pencil,
  Copy,
  Printer,
  Download,
  CheckCircle2,
  Ban,
  Check,
  Minus,
} from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useCurrencyFormat } from "@/hooks/general";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DateTimeCell } from "@/components/common/date-time-cell";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { toast } from "@/lib/toast";
import {
  PurchaseReturnStatusBadge,
  PrLineItemsView,
} from "@/components/purchases/purchase-returns";
import {
  usePurchaseReturn,
  useCreatePurchaseReturn,
  useCompletePurchaseReturn,
  useCancelPurchaseReturn,
  usePrintPurchaseReturn,
  useDownloadPurchaseReturnPdf,
  toDuplicatePayload,
} from "@/hooks/purchase-returns";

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

function ImpactRow({ label, done }: { label: string; done: boolean }) {
  return (
    <div className="flex items-center justify-between border-t border-slate-100 py-2.5 first:border-t-0 first:pt-0">
      <span className="text-[13px] text-slate-600">{label}</span>
      <span
        className={
          done
            ? "inline-flex items-center gap-1 text-[13px] font-medium text-emerald-700"
            : "inline-flex items-center gap-1 text-[13px] text-slate-400"
        }
      >
        {done ? <Check className="h-4 w-4" /> : <Minus className="h-4 w-4" />}
        {done ? "Yes" : "No"}
      </span>
    </div>
  );
}

export default function ViewPurchaseReturnPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const currency = useCurrencyFormat();
  const { data: purchaseReturn, isLoading } = usePurchaseReturn(id);

  const createPurchaseReturn = useCreatePurchaseReturn();
  const completePurchaseReturn = useCompletePurchaseReturn();
  const cancelPurchaseReturn = useCancelPurchaseReturn();
  const printPurchaseReturn = usePrintPurchaseReturn();
  const downloadPurchaseReturnPdf = useDownloadPurchaseReturnPdf();

  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);

  usePageHeader(
    purchaseReturn ? purchaseReturn.returnNumber : "Purchase Return",
    "Purchase return details.",
    undefined,
    [
      { label: "Purchase Returns", href: "/dashboard/purchases/returns" },
      { label: purchaseReturn?.returnNumber ?? "View" },
    ],
  );
  useSeo(purchaseReturn?.returnNumber ?? "Purchase Return", "View purchase return details.");

  if (isLoading) return <FullPageSpinner />;

  if (!purchaseReturn) {
    return <p className="text-[14px] text-slate-500">Purchase return not found.</p>;
  }

  const isDraft = purchaseReturn.status === "draft";
  const isCancellable = purchaseReturn.status === "draft" || purchaseReturn.status === "completed";
  const inventoryUpdated = purchaseReturn.status === "completed";

  const handleDuplicate = async () => {
    try {
      const created = await createPurchaseReturn.mutateAsync(toDuplicatePayload(purchaseReturn));
      toast.success({
        title: "Purchase Return Duplicated",
        description: `A draft copy of "${purchaseReturn.returnNumber}" has been created.`,
      });
      router.push(`/dashboard/purchases/returns/${created.id}/edit`);
    } catch (error) {
      toast.error({
        title: "Could Not Duplicate Purchase Return",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const handleDownloadPdf = () => {
    downloadPurchaseReturnPdf.mutate(
      { id: purchaseReturn.id, returnNumber: purchaseReturn.returnNumber },
      {
        onError: (error) =>
          toast.error({ title: "Could Not Download PDF", description: error.message }),
      },
    );
  };

  const handleComplete = async () => {
    try {
      const completed = await completePurchaseReturn.mutateAsync(purchaseReturn.id);
      toast.success({
        title: "Purchase Return Completed",
        description: `"${completed.returnNumber}" has been completed.`,
      });
    } catch (error) {
      toast.error({
        title: "Could Not Complete Purchase Return",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const handleCancel = async () => {
    try {
      await cancelPurchaseReturn.mutateAsync(purchaseReturn.id);
      toast.success({
        title: "Purchase Return Cancelled",
        description: `"${purchaseReturn.returnNumber}" has been cancelled.`,
      });
      setCancelConfirmOpen(false);
    } catch (error) {
      toast.error({
        title: "Could Not Cancel Purchase Return",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="outline"
          leftIcon={<ArrowLeft className="h-4 w-4" />}
          onClick={() => router.push("/dashboard/purchases/returns")}
        >
          Back
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <Can permission="purchase_returns.create">
            <Button
              variant="outline"
              leftIcon={<Copy className="h-4 w-4" />}
              isLoading={createPurchaseReturn.isPending}
              onClick={handleDuplicate}
            >
              Duplicate
            </Button>
          </Can>
          <Button
            variant="outline"
            leftIcon={<Printer className="h-4 w-4" />}
            isLoading={printPurchaseReturn.isPending}
            onClick={() => printPurchaseReturn.mutate(purchaseReturn.id)}
          >
            Print PDF
          </Button>
          <Button
            variant="outline"
            leftIcon={<Download className="h-4 w-4" />}
            isLoading={downloadPurchaseReturnPdf.isPending}
            onClick={handleDownloadPdf}
          >
            Download PDF
          </Button>
          {isCancellable && (
            <Can permission="purchase_returns.edit">
              <Button
                variant="outline"
                leftIcon={<Ban className="h-4 w-4" />}
                onClick={() => setCancelConfirmOpen(true)}
              >
                Cancel
              </Button>
            </Can>
          )}
          {isDraft && (
            <>
              <Can permission="purchase_returns.edit">
                <Button
                  variant="outline"
                  leftIcon={<CheckCircle2 className="h-4 w-4" />}
                  isLoading={completePurchaseReturn.isPending}
                  onClick={handleComplete}
                >
                  Complete Return
                </Button>
              </Can>
              <Can permission="purchase_returns.edit">
                <Button
                  leftIcon={<Pencil className="h-4 w-4" />}
                  onClick={() => router.push(`/dashboard/purchases/returns/${id}/edit`)}
                >
                  Edit
                </Button>
              </Can>
            </>
          )}
        </div>
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[17px] font-semibold text-slate-900">
              {purchaseReturn.returnNumber}
            </h2>
            <p className="mt-0.5 text-[13px] text-slate-500">{purchaseReturn.supplierName}</p>
          </div>
          <PurchaseReturnStatusBadge status={purchaseReturn.status} />
        </div>
      </Card>

      <Section title="Return Information">
        <DetailField label="Supplier" value={purchaseReturn.supplierName} />
        <DetailField label="Warehouse" value={purchaseReturn.warehouseName} />
        <DetailField
          label="Return Date"
          value={<DateTimeCell date={purchaseReturn.returnDate} showTime={false} />}
        />
        <DetailField
          label="Status"
          value={<PurchaseReturnStatusBadge status={purchaseReturn.status} />}
        />
        <DetailField label="Reason" value={purchaseReturn.reason || "—"} />
        <div className="sm:col-span-2">
          <DetailField label="Notes" value={purchaseReturn.notes || "—"} />
        </div>
      </Section>

      <Section title="References">
        <DetailField
          label="Purchase Order"
          value={
            purchaseReturn.purchaseOrderId ? (
              <Link
                href={`/dashboard/purchases/purchase-orders/${purchaseReturn.purchaseOrderId}`}
                className="font-medium text-brand-700 hover:underline"
              >
                {purchaseReturn.poNumber}
              </Link>
            ) : (
              "—"
            )
          }
        />
        <DetailField
          label="Goods Receipt"
          value={
            purchaseReturn.goodsReceiptId ? (
              <Link
                href={`/dashboard/purchases/goods-received/${purchaseReturn.goodsReceiptId}`}
                className="font-medium text-brand-700 hover:underline"
              >
                {purchaseReturn.grNumber}
              </Link>
            ) : (
              "—"
            )
          }
        />
      </Section>

      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Products</h2>
        <div className="mt-5">
          <PrLineItemsView lines={purchaseReturn.items} />
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Summary</h2>
        <div className="mt-5 flex flex-col gap-3 sm:ml-auto sm:w-80">
          <div className="flex items-center justify-between">
            <span className="text-[13px] text-slate-600">Total Items</span>
            <span className="text-[14px] font-medium text-slate-900">
              {purchaseReturn.items.length}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between border-t border-slate-200 pt-3">
            <span className="text-[14px] font-semibold text-slate-900">Grand Total</span>
            <span className="text-[16px] font-bold text-brand-700">
              {currency.format(purchaseReturn.total)}
            </span>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Inventory Impact</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          These update atomically when a return is completed.
        </p>
        <div className="mt-4">
          <ImpactRow label="Inventory Updated" done={inventoryUpdated} />
          <ImpactRow label="Warehouse Updated" done={inventoryUpdated} />
          <ImpactRow label="Stock Movement Created" done={inventoryUpdated} />
        </div>
      </Card>

      <ConfirmDialog
        open={cancelConfirmOpen}
        onOpenChange={setCancelConfirmOpen}
        title="Cancel Purchase Return"
        description={`Are you sure you want to cancel "${purchaseReturn.returnNumber}"?`}
        warning={
          isDraft
            ? "Cancelled returns can no longer be edited or completed."
            : "Cancelling a completed return does not reverse its inventory effect — it only stops it from counting toward future returns."
        }
        variant="destructive"
        confirmLabel="Cancel Return"
        loading={cancelPurchaseReturn.isPending}
        onConfirm={handleCancel}
      />
    </div>
  );
}
