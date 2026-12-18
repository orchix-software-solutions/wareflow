"use client";

import { useCurrencyFormat } from "@/hooks/general";

export interface SalesOrderSummaryProps {
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[13px] text-slate-600">{label}</span>
      <span className="text-[14px] font-medium text-slate-900">{value}</span>
    </div>
  );
}

/** Order totals block for sales orders (no shipping field). */
export function SalesOrderSummary({
  subtotal,
  discountAmount,
  taxAmount,
  total,
}: SalesOrderSummaryProps) {
  const currency = useCurrencyFormat();

  return (
    <div className="flex flex-col gap-3 sm:ml-auto sm:w-80">
      <SummaryRow label="Subtotal" value={currency.format(subtotal)} />
      <SummaryRow label="Discount" value={`− ${currency.format(discountAmount)}`} />
      <SummaryRow label="Tax" value={currency.format(taxAmount)} />
      <div className="mt-1 flex items-center justify-between border-t border-slate-200 pt-3">
        <span className="text-[14px] font-semibold text-slate-900">Grand Total</span>
        <span className="text-[16px] font-bold text-brand-700">{currency.format(total)}</span>
      </div>
    </div>
  );
}
