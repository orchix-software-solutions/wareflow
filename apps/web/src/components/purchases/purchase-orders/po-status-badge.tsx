import { cn } from "@/lib/utils";
import type { PurchaseOrderStatus } from "@/types/purchase-order";

const STATUS_LABEL: Record<PurchaseOrderStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  partially_received: "Partially Received",
  received: "Received",
  cancelled: "Cancelled",
};

const STATUS_STYLES: Record<PurchaseOrderStatus, string> = {
  draft: "bg-slate-100 text-slate-600",
  sent: "bg-brand-50 text-brand-700",
  partially_received: "bg-amber-50 text-amber-700",
  received: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-red-50 text-red-600",
};

/** Status filter/select options, in the exact enum order the backend uses. */
export const PO_STATUS_OPTIONS: { label: string; value: PurchaseOrderStatus }[] = (
  Object.keys(STATUS_LABEL) as PurchaseOrderStatus[]
).map((value) => ({ label: STATUS_LABEL[value], value }));

export function purchaseOrderStatusLabel(status: PurchaseOrderStatus): string {
  return STATUS_LABEL[status];
}

export function PoStatusBadge({ status }: { status: PurchaseOrderStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-medium",
        STATUS_STYLES[status],
      )}
    >
      {purchaseOrderStatusLabel(status)}
    </span>
  );
}
