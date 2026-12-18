"use client";

import { cn } from "@/lib/utils";

export const QUOTATION_STATUS_OPTIONS = [
  { label: "Draft", value: "draft" },
  { label: "Sent", value: "sent" },
  { label: "Accepted", value: "accepted" },
  { label: "Rejected", value: "rejected" },
  { label: "Expired", value: "expired" },
  { label: "Cancelled", value: "cancelled" },
];

const STATUS_MAP = {
  draft: { label: "Draft", className: "bg-slate-100 text-slate-600" },
  sent: { label: "Sent", className: "bg-blue-50 text-blue-700" },
  accepted: { label: "Accepted", className: "bg-emerald-50 text-emerald-700" },
  rejected: { label: "Rejected", className: "bg-red-50 text-red-700" },
  expired: { label: "Expired", className: "bg-amber-50 text-amber-700" },
  cancelled: { label: "Cancelled", className: "bg-slate-100 text-slate-500" },
} as const;

export function QuotationStatusBadge({ status }: { status: string }) {
  const config = STATUS_MAP[status as keyof typeof STATUS_MAP] ?? {
    label: status,
    className: "bg-slate-100 text-slate-600",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-medium",
        config.className,
      )}
    >
      {config.label}
    </span>
  );
}
