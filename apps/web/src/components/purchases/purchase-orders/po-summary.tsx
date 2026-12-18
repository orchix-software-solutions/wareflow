"use client";

import { Input } from "@/components/ui/input";
import { useCurrencyFormat } from "@/hooks/general";

interface PurchaseOrderSummaryProps {
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
  shippingAmount: number | string;
  onShippingChange?: (value: string) => void;
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[13px] text-slate-600">{label}</span>
      <span className="text-[14px] font-medium text-slate-900">{value}</span>
    </div>
  );
}

/** Order totals block — editable shipping (pass onShippingChange) or read-only (omit it). */
export function PurchaseOrderSummary({
  subtotal,
  discountAmount,
  taxAmount,
  total,
  shippingAmount,
  onShippingChange,
}: PurchaseOrderSummaryProps) {
  const currency = useCurrencyFormat();

  return (
    <div className="flex flex-col gap-3 sm:ml-auto sm:w-80">
      <SummaryRow label="Subtotal" value={currency.format(subtotal)} />
      <SummaryRow label="Discount" value={`− ${currency.format(discountAmount)}`} />
      <SummaryRow label="Tax" value={currency.format(taxAmount)} />
      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] text-slate-600">Shipping</span>
        {onShippingChange ? (
          <div className="w-32">
            <Input
              type="number"
              step={currency.step}
              value={shippingAmount}
              leftIcon={currency.position === "before" ? currency.symbol : undefined}
              rightIcon={currency.position === "after" ? currency.symbol : undefined}
              onChange={(e) => onShippingChange(e.target.value)}
            />
          </div>
        ) : (
          <span className="text-[14px] font-medium text-slate-900">
            {currency.format(Number(shippingAmount))}
          </span>
        )}
      </div>
      <div className="mt-1 flex items-center justify-between border-t border-slate-200 pt-3">
        <span className="text-[14px] font-semibold text-slate-900">Grand Total</span>
        <span className="text-[16px] font-bold text-brand-700">{currency.format(total)}</span>
      </div>
    </div>
  );
}
