"use client";

import { useCurrencyFormat } from "@/hooks/general";
import type { SalesOrderItem } from "@/types/sales-order";

interface SoLineItemsViewProps {
  lines: SalesOrderItem[];
}

/** Read-only line-items table for the Sales Order view page. */
export function SoLineItemsView({ lines }: SoLineItemsViewProps) {
  const currency = useCurrencyFormat();

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[900px] border-separate border-spacing-0 text-[13px]">
        <thead>
          <tr className="text-left text-[12px] font-medium uppercase tracking-[0.04em] text-slate-500">
            <th className="pb-2 pr-3">Product</th>
            <th className="pb-2 pr-3" style={{ width: 90 }}>
              Unit
            </th>
            <th className="pb-2 pr-3">Description</th>
            <th className="pb-2 pr-3 text-right" style={{ width: 100 }}>
              Qty
            </th>
            <th className="pb-2 pr-3 text-right" style={{ width: 100 }}>
              Delivered
            </th>
            <th className="pb-2 pr-3 text-right" style={{ width: 120 }}>
              Unit Price
            </th>
            <th className="pb-2 pr-3 text-right" style={{ width: 110 }}>
              Discount
            </th>
            <th className="pb-2 pr-3 text-right" style={{ width: 90 }}>
              Tax %
            </th>
            <th className="pb-2 text-right" style={{ width: 120 }}>
              Line Total
            </th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l) => (
            <tr key={l.id} className="border-t border-slate-100">
              <td className="py-2.5 pr-3 font-medium text-slate-900">{l.productName}</td>
              <td className="py-2.5 pr-3 text-slate-600">{l.unit}</td>
              <td className="py-2.5 pr-3 text-slate-600">{l.description || "—"}</td>
              <td className="py-2.5 pr-3 text-right text-slate-900">{l.quantityOrdered}</td>
              <td
                className={`py-2.5 pr-3 text-right font-medium ${
                  l.quantityDelivered >= l.quantityOrdered
                    ? "text-emerald-600"
                    : l.quantityDelivered > 0
                      ? "text-amber-600"
                      : "text-slate-400"
                }`}
              >
                {l.quantityDelivered}
              </td>
              <td className="py-2.5 pr-3 text-right text-slate-900">
                {currency.format(l.unitPrice)}
              </td>
              <td className="py-2.5 pr-3 text-right text-slate-900">
                {currency.format(l.discountAmount)}
              </td>
              <td className="py-2.5 pr-3 text-right text-slate-900">{l.taxRate}%</td>
              <td className="py-2.5 text-right font-medium text-slate-900">
                {currency.format(l.lineTotal)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
