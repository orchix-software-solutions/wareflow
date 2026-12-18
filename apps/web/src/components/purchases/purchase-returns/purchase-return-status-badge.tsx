import { cn } from "@/lib/utils";
import type { PurchaseReturnStatus } from "@/types/purchase-return";

const STATUS_LABEL: Record<PurchaseReturnStatus, string> = {
  draft: "Draft",
  completed: "Completed",
  cancelled: "Cancelled",
};

const STATUS_STYLES: Record<PurchaseReturnStatus, string> = {
  draft: "bg-slate-100 text-slate-600",
  completed: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-red-50 text-red-600",
};

/** Status filter/select options, in the exact enum order the backend uses. */
export const PR_STATUS_OPTIONS: { label: string; value: PurchaseReturnStatus }[] = (
  Object.keys(STATUS_LABEL) as PurchaseReturnStatus[]
).map((value) => ({ label: STATUS_LABEL[value], value }));

export function purchaseReturnStatusLabel(status: PurchaseReturnStatus): string {
  return STATUS_LABEL[status];
}

export function PurchaseReturnStatusBadge({ status }: { status: PurchaseReturnStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-medium",
        STATUS_STYLES[status],
      )}
    >
      {purchaseReturnStatusLabel(status)}
    </span>
  );
}
