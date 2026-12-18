"use client";

import { Can } from "@/components/common/can";
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Pencil, Printer, Download, CheckCircle } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DateTimeCell } from "@/components/common/date-time-cell";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { toast } from "@/lib/toast";
import { GrStatusBadge } from "@/components/purchases/goods-received";
import {
  useGoodsReceipt,
  useConfirmGoodsReceipt,
  usePrintGoodsReceipt,
  useDownloadGoodsReceiptPdf,
} from "@/hooks/goods-received";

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

export default function ViewGoodsReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: gr, isLoading } = useGoodsReceipt(id);

  const confirmGoodsReceipt = useConfirmGoodsReceipt();
  const printGoodsReceipt = usePrintGoodsReceipt();
  const downloadGoodsReceiptPdf = useDownloadGoodsReceiptPdf();

  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);

  usePageHeader(gr ? gr.grNumber : "Goods Receipt", "Goods receipt details.", undefined, [
    { label: "Goods Received", href: "/dashboard/purchases/goods-received" },
    { label: gr?.grNumber ?? "View" },
  ]);
  useSeo(gr?.grNumber ?? "Goods Receipt", "View goods receipt details.");

  if (isLoading) return <FullPageSpinner />;
  if (!gr) return <p className="text-[14px] text-slate-500">Goods receipt not found.</p>;

  const isDraft = gr.status === "draft";

  const handleDownloadPdf = () => {
    downloadGoodsReceiptPdf.mutate(
      { id: gr.id, grNumber: gr.grNumber },
      {
        onError: (error) =>
          toast.error({ title: "Could Not Download PDF", description: error.message }),
      },
    );
  };

  const handleConfirm = async () => {
    try {
      await confirmGoodsReceipt.mutateAsync({ id: gr.id });
      toast.success({
        title: "Goods Receipt Confirmed",
        description: `"${gr.grNumber}" has been confirmed.`,
      });
      setConfirmDialogOpen(false);
    } catch (error) {
      toast.error({
        title: "Could Not Confirm Goods Receipt",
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
          onClick={() => router.push("/dashboard/purchases/goods-received")}
        >
          Back
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            leftIcon={<Printer className="h-4 w-4" />}
            isLoading={printGoodsReceipt.isPending}
            onClick={() => printGoodsReceipt.mutate(gr.id)}
          >
            Print PDF
          </Button>
          <Button
            variant="outline"
            leftIcon={<Download className="h-4 w-4" />}
            isLoading={downloadGoodsReceiptPdf.isPending}
            onClick={handleDownloadPdf}
          >
            Download PDF
          </Button>
          {isDraft && (
            <>
              <Can permission="goods_received.edit">
                <Button
                  variant="outline"
                  leftIcon={<CheckCircle className="h-4 w-4" />}
                  onClick={() => setConfirmDialogOpen(true)}
                >
                  Confirm
                </Button>
              </Can>
              <Can permission="goods_received.edit">
                <Button
                  leftIcon={<Pencil className="h-4 w-4" />}
                  onClick={() => router.push(`/dashboard/purchases/goods-received/${id}/edit`)}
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
            <h2 className="text-[17px] font-semibold text-slate-900">{gr.grNumber}</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">{gr.supplierName}</p>
          </div>
          <GrStatusBadge status={gr.status} />
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Receipt Information</h2>
        <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <DetailField label="PO Number" value={gr.poNumber} />
          <DetailField label="Supplier" value={gr.supplierName} />
          <DetailField label="Warehouse" value={gr.warehouseName} />
          <DetailField
            label="Received Date"
            value={<DateTimeCell date={gr.receivedDate} showTime={false} />}
          />
          <DetailField label="Status" value={<GrStatusBadge status={gr.status} />} />
          <div className="sm:col-span-2">
            <DetailField label="Notes" value={gr.notes || "—"} />
          </div>
        </dl>
      </Card>

      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Items</h2>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="pb-3 text-left text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
                  Product
                </th>
                <th className="pb-3 text-left text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
                  Unit
                </th>
                <th className="pb-3 text-right text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
                  Qty Ordered
                </th>
                <th className="pb-3 text-right text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
                  Qty Received
                </th>
                <th className="pb-3 text-left text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
                  Notes
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {gr.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-3 text-slate-900">{item.productName}</td>
                  <td className="py-3 text-slate-600">{item.unit}</td>
                  <td className="py-3 text-right text-slate-600">{item.quantityOrdered}</td>
                  <td className="py-3 text-right font-medium text-slate-900">
                    {item.quantityReceived}
                  </td>
                  <td className="py-3 text-slate-500">{item.notes || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <ConfirmDialog
        open={confirmDialogOpen}
        onOpenChange={(open) => !open && setConfirmDialogOpen(false)}
        title="Confirm Goods Receipt"
        description={`Are you sure you want to confirm "${gr.grNumber}"?`}
        warning="Confirmed goods receipts can no longer be edited."
        confirmLabel="Confirm Receipt"
        loading={confirmGoodsReceipt.isPending}
        onConfirm={handleConfirm}
      />
    </div>
  );
}
