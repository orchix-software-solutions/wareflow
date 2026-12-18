"use client";

import { Can } from "@/components/common/can";
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Pencil,
  Copy,
  Printer,
  Download,
  Send,
  Ban,
  CheckCircle,
  Truck,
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
  SoStatusBadge,
  SoLineItemsView,
  SalesOrderSummary,
  SoSendDialog,
} from "@/components/sales/sales-orders";
import {
  useSalesOrder,
  useCreateSalesOrder,
  useCancelSalesOrder,
  useConfirmSalesOrder,
  useDeliverSalesOrder,
  usePrintSalesOrder,
  useDownloadSalesOrderPdf,
  toDuplicateSalesOrderPayload,
} from "@/hooks/sales-orders";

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

export default function ViewSalesOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const currency = useCurrencyFormat();
  const { data: salesOrder, isLoading } = useSalesOrder(id);

  const createSalesOrder = useCreateSalesOrder();
  const cancelSalesOrder = useCancelSalesOrder();
  const confirmSalesOrder = useConfirmSalesOrder();
  const deliverSalesOrder = useDeliverSalesOrder();
  const printSalesOrder = usePrintSalesOrder();
  const downloadSalesOrderPdf = useDownloadSalesOrderPdf();

  const [sendDialogOpen, setSendDialogOpen] = useState(false);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [deliverDialogOpen, setDeliverDialogOpen] = useState(false);

  usePageHeader(
    salesOrder ? salesOrder.soNumber : "Sales Order",
    "Sales order details.",
    undefined,
    [
      { label: "Sales Orders", href: "/dashboard/sales/orders" },
      { label: salesOrder?.soNumber ?? "View" },
    ],
  );
  useSeo(salesOrder?.soNumber ?? "Sales Order", "View sales order details.");

  if (isLoading) return <FullPageSpinner />;

  if (!salesOrder) {
    return <p className="text-[14px] text-slate-500">Sales order not found.</p>;
  }

  const isCancelled = salesOrder.status === "cancelled";
  const isDelivered = salesOrder.status === "delivered";
  const isFinalized = isDelivered || isCancelled;
  const isDraft = salesOrder.status === "draft";
  const canDeliver =
    salesOrder.status === "confirmed" || salesOrder.status === "partially_delivered";
  const outstanding = salesOrder.items.reduce(
    (n, i) => n + Math.max(0, i.quantityOrdered - i.quantityDelivered),
    0,
  );

  const handleDuplicate = async () => {
    try {
      const created = await createSalesOrder.mutateAsync(toDuplicateSalesOrderPayload(salesOrder));
      toast.success({
        title: "Sales Order Duplicated",
        description: `A draft copy of "${salesOrder.soNumber}" has been created.`,
      });
      router.push(`/dashboard/sales/orders/${created.id}/edit`);
    } catch (error) {
      toast.error({
        title: "Could Not Duplicate Sales Order",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const handleDownloadPdf = () => {
    downloadSalesOrderPdf.mutate(
      { id: salesOrder.id, soNumber: salesOrder.soNumber },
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
      await cancelSalesOrder.mutateAsync(salesOrder.id);
      toast.success({
        title: "Sales Order Cancelled",
        description: `"${salesOrder.soNumber}" has been cancelled.`,
      });
      setCancelConfirmOpen(false);
    } catch (error) {
      toast.error({
        title: "Could Not Cancel Sales Order",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const handleConfirm = async () => {
    try {
      await confirmSalesOrder.mutateAsync(salesOrder.id);
      toast.success({
        title: "Sales Order Confirmed",
        description: `"${salesOrder.soNumber}" has been confirmed.`,
      });
      setConfirmDialogOpen(false);
    } catch (error) {
      toast.error({
        title: "Could Not Confirm Sales Order",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const handleDeliver = async () => {
    try {
      await deliverSalesOrder.mutateAsync(salesOrder.id);
      toast.success({
        title: "Delivery Recorded",
        description: `"${salesOrder.soNumber}" shipped. Stock has been reduced.`,
      });
      setDeliverDialogOpen(false);
    } catch (error) {
      toast.error({
        title: "Could Not Deliver",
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
          onClick={() => router.push("/dashboard/sales/orders")}
        >
          Back
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <Can permission="sales_orders.create">
            <Button
              variant="outline"
              leftIcon={<Copy className="h-4 w-4" />}
              isLoading={createSalesOrder.isPending}
              onClick={handleDuplicate}
            >
              Duplicate
            </Button>
          </Can>
          <Button
            variant="outline"
            leftIcon={<Printer className="h-4 w-4" />}
            isLoading={printSalesOrder.isPending}
            onClick={() => printSalesOrder.mutate(salesOrder.id)}
          >
            Print PDF
          </Button>
          <Button
            variant="outline"
            leftIcon={<Download className="h-4 w-4" />}
            isLoading={downloadSalesOrderPdf.isPending}
            onClick={handleDownloadPdf}
          >
            Download PDF
          </Button>
          <Can permission="sales_orders.edit">
            <Button
              variant="outline"
              leftIcon={<Send className="h-4 w-4" />}
              disabled={isCancelled}
              onClick={() => setSendDialogOpen(true)}
            >
              Send
            </Button>
          </Can>
          {isDraft && (
            <Can permission="sales_orders.edit">
              <Button
                variant="outline"
                leftIcon={<CheckCircle className="h-4 w-4" />}
                onClick={() => setConfirmDialogOpen(true)}
              >
                Confirm
              </Button>
            </Can>
          )}
          {canDeliver && (
            <Can permission="sales_orders.deliver">
              <Button
                leftIcon={<Truck className="h-4 w-4" />}
                onClick={() => setDeliverDialogOpen(true)}
              >
                Deliver
              </Button>
            </Can>
          )}
          {!isFinalized && (
            <Can permission="sales_orders.edit">
              <Button
                variant="outline"
                leftIcon={<Ban className="h-4 w-4" />}
                onClick={() => setCancelConfirmOpen(true)}
              >
                Cancel Order
              </Button>
            </Can>
          )}
          <Can permission="sales_orders.edit">
            <Button
              leftIcon={<Pencil className="h-4 w-4" />}
              disabled={isFinalized}
              onClick={() => router.push(`/dashboard/sales/orders/${id}/edit`)}
            >
              Edit
            </Button>
          </Can>
        </div>
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[17px] font-semibold text-slate-900">{salesOrder.soNumber}</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">{salesOrder.customerName}</p>
          </div>
          <SoStatusBadge status={salesOrder.status} />
        </div>
      </Card>

      <Section title="Order Information">
        <DetailField label="Customer" value={salesOrder.customerName} />
        <DetailField label="Warehouse" value={salesOrder.warehouseName} />
        <DetailField
          label="Order Date"
          value={<DateTimeCell date={salesOrder.orderDate} showTime={false} />}
        />
        <DetailField
          label="Expected Delivery Date"
          value={
            salesOrder.expectedDeliveryDate ? (
              <DateTimeCell date={salesOrder.expectedDeliveryDate} showTime={false} />
            ) : (
              "—"
            )
          }
        />
        <DetailField label="Sales Person" value={salesOrder.salesPerson || "—"} />
        <DetailField label="Status" value={<SoStatusBadge status={salesOrder.status} />} />
        {salesOrder.customerReference && (
          <DetailField label="Customer Reference" value={salesOrder.customerReference} />
        )}
        {salesOrder.internalReference && (
          <DetailField label="Internal Reference" value={salesOrder.internalReference} />
        )}
        <DetailField label="Currency" value={currency.symbol} />
      </Section>

      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Products</h2>
        <div className="mt-5">
          <SoLineItemsView lines={salesOrder.items} />
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Summary</h2>
        <div className="mt-5">
          <SalesOrderSummary
            subtotal={salesOrder.subtotal}
            discountAmount={salesOrder.discountAmount}
            taxAmount={salesOrder.taxAmount}
            total={salesOrder.total}
          />
        </div>
      </Card>

      {salesOrder.notes && (
        <Card className="p-6">
          <h2 className="text-[15px] font-semibold text-slate-900">Notes</h2>
          <p className="mt-3 text-[14px] text-slate-700 whitespace-pre-wrap">{salesOrder.notes}</p>
        </Card>
      )}

      {salesOrder.termsAndConditions && (
        <Card className="p-6">
          <h2 className="text-[15px] font-semibold text-slate-900">Terms &amp; Conditions</h2>
          <p className="mt-3 text-[14px] text-slate-700 whitespace-pre-wrap">
            {salesOrder.termsAndConditions}
          </p>
        </Card>
      )}

      <SoSendDialog
        open={sendDialogOpen}
        onOpenChange={setSendDialogOpen}
        salesOrder={salesOrder}
      />

      <ConfirmDialog
        open={confirmDialogOpen}
        onOpenChange={setConfirmDialogOpen}
        title="Confirm Sales Order"
        description={`Are you sure you want to confirm "${salesOrder.soNumber}"?`}
        confirmLabel="Confirm Order"
        loading={confirmSalesOrder.isPending}
        onConfirm={handleConfirm}
      />

      <ConfirmDialog
        open={deliverDialogOpen}
        onOpenChange={setDeliverDialogOpen}
        title="Deliver Sales Order"
        description={`Ship all ${outstanding} outstanding unit(s) on "${salesOrder.soNumber}"? Stock will be reduced in the order's warehouse.`}
        confirmLabel="Deliver"
        loading={deliverSalesOrder.isPending}
        onConfirm={handleDeliver}
      />

      <ConfirmDialog
        open={cancelConfirmOpen}
        onOpenChange={setCancelConfirmOpen}
        title="Cancel Sales Order"
        description={`Are you sure you want to cancel "${salesOrder.soNumber}"?`}
        warning="Cancelled sales orders can no longer be edited or sent."
        variant="destructive"
        confirmLabel="Cancel Order"
        loading={cancelSalesOrder.isPending}
        onConfirm={handleCancel}
      />
    </div>
  );
}
