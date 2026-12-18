"use client";

const STATUS_MAP = {
  draft: { label: "Draft", className: "bg-slate-100 text-slate-600" },
  confirmed: { label: "Confirmed", className: "bg-emerald-50 text-emerald-700" },
} as const;

export const GR_STATUS_OPTIONS = [
  { label: "Draft", value: "draft" },
  { label: "Confirmed", value: "confirmed" },
];

export function GrStatusBadge({ status }: { status: string }) {
  const config = STATUS_MAP[status as keyof typeof STATUS_MAP] ?? {
    label: status,
    className: "bg-slate-100 text-slate-600",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${config.className}`}
    >
      {config.label}
    </span>
  );
}
