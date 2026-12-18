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
import { toast } from "@/lib/toast";
import {
  PoStatusBadge,
  PurchaseOrderLineItemsView,
  PurchaseOrderSummary,
  PurchaseOrderSendDialog,
} from "@/components/purchases/purchase-orders";
import {
  usePurchaseOrder,
  useCreatePurchaseOrder,
  useCancelPurchaseOrder,
  usePrintPurchaseOrder,
  useDownloadPurchaseOrderPdf,
  toDuplicatePayload,
} from "@/hooks/purchase-orders";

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

export default function ViewPurchaseOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const currency = useCurrencyFormat();
  const { data: purchaseOrder, isLoading } = usePurchaseOrder(id);

  const createPurchaseOrder = useCreatePurchaseOrder();
  const cancelPurchaseOrder = useCancelPurchaseOrder();
  const printPurchaseOrder = usePrintPurchaseOrder();
  const downloadPurchaseOrderPdf = useDownloadPurchaseOrderPdf();

  const [sendDialogOpen, setSendDialogOpen] = useState(false);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);

  usePageHeader(
    purchaseOrder ? purchaseOrder.poNumber : "Purchase Order",
    "Purchase order details.",
    undefined,
    [
      { label: "Purchase Orders", href: "/dashboard/purchases/purchase-orders" },
      { label: purchaseOrder?.poNumber ?? "View" },
    ],
  );
  useSeo(purchaseOrder?.poNumber ?? "Purchase Order", "View purchase order details.");

  if (isLoading) return <FullPageSpinner />;

  if (!purchaseOrder) {
    return <p className="text-[14px] text-slate-500">Purchase order not found.</p>;
  }

  const isCancelled = purchaseOrder.status === "cancelled";
  const isFinalized = purchaseOrder.status === "received" || isCancelled;

  const handleDuplicate = async () => {
    try {
      const created = await createPurchaseOrder.mutateAsync(toDuplicatePayload(purchaseOrder));
      toast.success({
        title: "Purchase Order Duplicated",
        description: `A draft copy of "${purchaseOrder.poNumber}" has been created.`,
      });
      router.push(`/dashboard/purchases/purchase-orders/${created.id}/edit`);
    } catch (error) {
      toast.error({
        title: "Could Not Duplicate Purchase Order",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const handleDownloadPdf = () => {
    downloadPurchaseOrderPdf.mutate(
      { id: purchaseOrder.id, poNumber: purchaseOrder.poNumber },
      {
        onError: (error) =>
          toast.error({
            title: "Could Not Download PDF",
            description: error.message,
          }),
      },
    );
  };

  const handleCancel = async () => {
    try {
      await cancelPurchaseOrder.mutateAsync(purchaseOrder.id);
      toast.success({
        title: "Purchase Order Cancelled",
        description: `"${purchaseOrder.poNumber}" has been cancelled.`,
      });
      setCancelConfirmOpen(false);
    } catch (error) {
      toast.error({
        title: "Could Not Cancel Purchase Order",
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
          onClick={() => router.push("/dashboard/purchases/purchase-orders")}
        >
          Back
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <Can permission="purchase_orders.create">
            <Button
              variant="outline"
              leftIcon={<Copy className="h-4 w-4" />}
              isLoading={createPurchaseOrder.isPending}
              onClick={handleDuplicate}
            >
              Duplicate
            </Button>
          </Can>
          <Button
            variant="outline"
            leftIcon={<Printer className="h-4 w-4" />}
            isLoading={printPurchaseOrder.isPending}
            onClick={() => printPurchaseOrder.mutate(purchaseOrder.id)}
          >
            Print PDF
          </Button>
          <Button
            variant="outline"
            leftIcon={<Download className="h-4 w-4" />}
            isLoading={downloadPurchaseOrderPdf.isPending}
            onClick={handleDownloadPdf}
          >
            Download PDF
          </Button>
          <Can permission="purchase_orders.edit">
            <Button
              variant="outline"
              leftIcon={<Send className="h-4 w-4" />}
              disabled={isCancelled}
              onClick={() => setSendDialogOpen(true)}
            >
              Send
            </Button>
          </Can>
          {!isFinalized && (
            <Can permission="purchase_orders.edit">
              <Button
                variant="outline"
                leftIcon={<Ban className="h-4 w-4" />}
                onClick={() => setCancelConfirmOpen(true)}
              >
                Cancel Order
              </Button>
            </Can>
          )}
          <Can permission="purchase_orders.edit">
            <Button
              leftIcon={<Pencil className="h-4 w-4" />}
              disabled={isFinalized}
              onClick={() => router.push(`/dashboard/purchases/purchase-orders/${id}/edit`)}
            >
              Edit
            </Button>
          </Can>
        </div>
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[17px] font-semibold text-slate-900">{purchaseOrder.poNumber}</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">{purchaseOrder.supplierName}</p>
          </div>
          <PoStatusBadge status={purchaseOrder.status} />
        </div>
      </Card>

      <Section title="Purchase Information">
        <DetailField label="Supplier" value={purchaseOrder.supplierName} />
        <DetailField label="Warehouse" value={purchaseOrder.warehouseName} />
        <DetailField
          label="Order Date"
          value={<DateTimeCell date={purchaseOrder.orderDate} showTime={false} />}
        />
        <DetailField
          label="Expected Delivery Date"
          value={
            purchaseOrder.expectedDate ? (
              <DateTimeCell date={purchaseOrder.expectedDate} showTime={false} />
            ) : (
              "—"
            )
          }
        />
        <DetailField label="Currency" value={currency.symbol} />
        <DetailField label="Status" value={<PoStatusBadge status={purchaseOrder.status} />} />
        <div className="sm:col-span-2">
          <DetailField label="Notes" value={purchaseOrder.notes || "—"} />
        </div>
      </Section>

      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Products</h2>
        <div className="mt-5">
          <PurchaseOrderLineItemsView lines={purchaseOrder.items} />
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Summary</h2>
        <div className="mt-5">
          <PurchaseOrderSummary
            subtotal={purchaseOrder.subtotal}
            discountAmount={purchaseOrder.discountAmount}
            taxAmount={purchaseOrder.taxAmount}
            total={purchaseOrder.total}
            shippingAmount={purchaseOrder.shippingAmount}
          />
        </div>
      </Card>

      <PurchaseOrderSendDialog
        open={sendDialogOpen}
        onOpenChange={setSendDialogOpen}
        purchaseOrder={purchaseOrder}
      />

      <ConfirmDialog
        open={cancelConfirmOpen}
        onOpenChange={setCancelConfirmOpen}
        title="Cancel Purchase Order"
        description={`Are you sure you want to cancel "${purchaseOrder.poNumber}"?`}
        warning="Cancelled purchase orders can no longer be edited or sent."
        variant="destructive"
        confirmLabel="Cancel Order"
        loading={cancelPurchaseOrder.isPending}
        onConfirm={handleCancel}
      />
    </div>
  );
}
