import { cn } from "@/lib/utils";
import type { SalesOrderStatus } from "@/types/sales-order";

const STATUS_LABEL: Record<SalesOrderStatus, string> = {
  draft: "Draft",
  confirmed: "Confirmed",
  partially_delivered: "Partially Delivered",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const STATUS_STYLES: Record<SalesOrderStatus, string> = {
  draft: "bg-slate-100 text-slate-600",
  confirmed: "bg-brand-50 text-brand-700",
  partially_delivered: "bg-amber-50 text-amber-700",
  delivered: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-red-50 text-red-600",
};

/** Status filter/select options, in the exact enum order the backend uses. */
export const SO_STATUS_OPTIONS: { label: string; value: SalesOrderStatus }[] = (
  Object.keys(STATUS_LABEL) as SalesOrderStatus[]
).map((value) => ({ label: STATUS_LABEL[value], value }));

export function salesOrderStatusLabel(status: SalesOrderStatus): string {
  return STATUS_LABEL[status];
}

export function SoStatusBadge({ status }: { status: SalesOrderStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-medium",
        STATUS_STYLES[status],
      )}
    >
      {salesOrderStatusLabel(status)}
    </span>
  );
}
