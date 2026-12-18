"use client";

import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Package } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  DashboardLowStockRow,
  DashboardMovement,
  DashboardTopProduct,
} from "@/types/dashboard";

function Thumb({ imageUrl }: { imageUrl: string | null }) {
  return imageUrl ? (
    <img
      src={imageUrl}
      alt=""
      className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 object-cover"
    />
  ) : (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
      <Package className="h-4 w-4" />
    </span>
  );
}

function Empty({ message }: { message: string }) {
  return <p className="py-10 text-center text-[14px] text-slate-400">{message}</p>;
}

/** One list row: leading visual, two-line text that truncates, trailing value. */
function Row({
  href,
  lead,
  title,
  subtitle,
  trail,
}: {
  href?: string;
  lead: React.ReactNode;
  title: string;
  subtitle: React.ReactNode;
  trail: React.ReactNode;
}) {
  const inner = (
    <>
      {lead}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-medium text-slate-800 group-hover:text-brand-600">
          {title}
        </p>
        <p className="truncate text-[12px] text-slate-500">{subtitle}</p>
      </div>
      <div className="shrink-0 text-right">{trail}</div>
    </>
  );
  const cls =
    "group -mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-slate-50";
  return (
    <li>
      {href ? (
        <Link href={href} className={cls}>
          {inner}
        </Link>
      ) : (
        <div className={cls}>{inner}</div>
      )}
    </li>
  );
}

const LIST = "divide-y divide-slate-100";

export function TopProductsTable({
  rows,
  formatCurrency,
}: {
  rows: DashboardTopProduct[];
  formatCurrency: (value: number) => string;
}) {
  if (rows.length === 0) return <Empty message="No products sold in this period." />;
  return (
    <ul className={LIST}>
      {rows.map((row) => (
        <Row
          key={row.productId}
          href={`/dashboard/products/${row.productId}`}
          lead={<Thumb imageUrl={row.imageUrl} />}
          title={row.name}
          subtitle={row.sku}
          trail={
            <>
              <p className="text-[14px] font-semibold tabular-nums text-slate-900">
                {formatCurrency(row.value)}
              </p>
              <p className="text-[12px] tabular-nums text-slate-500">
                {row.quantity.toLocaleString()} sold
              </p>
            </>
          }
        />
      ))}
    </ul>
  );
}

export function LowStockTable({ rows }: { rows: DashboardLowStockRow[] }) {
  if (rows.length === 0)
    return <Empty message="Every tracked product is above its reorder level." />;
  return (
    <ul className={LIST}>
      {rows.map((row) => {
        const out = row.onHand <= 0;
        const pct =
          row.reorderLevel > 0
            ? Math.min(100, Math.max(0, (row.onHand / row.reorderLevel) * 100))
            : 0;
        return (
          <Row
            key={row.productId}
            href={`/dashboard/inventory/stock-overview/${row.productId}`}
            lead={<Thumb imageUrl={row.imageUrl} />}
            title={row.name}
            subtitle={row.sku}
            trail={
              <>
                <p
                  className={cn(
                    "text-[14px] font-semibold tabular-nums",
                    out ? "text-red-600" : "text-amber-600",
                  )}
                >
                  {out ? "Out of stock" : row.onHand.toLocaleString()}
                </p>
                <p className="text-[12px] tabular-nums text-slate-500">
                  of {row.reorderLevel.toLocaleString()} min
                </p>
                <span className="ml-auto mt-1 block h-1 w-16 overflow-hidden rounded-full bg-slate-100">
                  <span
                    className={cn("block h-full rounded-full", out ? "bg-red-500" : "bg-amber-500")}
                    style={{ width: `${pct}%` }}
                  />
                </span>
              </>
            }
          />
        );
      })}
    </ul>
  );
}

const MOVEMENT_LABELS: Record<string, string> = {
  opening_stock: "Opening stock",
  purchase_receipt: "Purchase receipt",
  purchase_return: "Purchase return",
  sale: "Sale",
  sales_return: "Sales return",
  stock_adjustment: "Adjustment",
  stock_transfer_in: "Transfer in",
  stock_transfer_out: "Transfer out",
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export function MovementsTable({ rows }: { rows: DashboardMovement[] }) {
  if (rows.length === 0) return <Empty message="No stock movements yet." />;
  return (
    <ul className={LIST}>
      {rows.map((row) => {
        const isIn = row.direction === "in";
        const Arrow = isIn ? ArrowDownLeft : ArrowUpRight;
        return (
          <Row
            key={row.id}
            href={`/dashboard/inventory/stock-movements/${row.id}`}
            lead={
              <span
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                  isIn ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600",
                )}
              >
                <Arrow className="h-4 w-4" />
              </span>
            }
            title={row.productName ?? "Unknown product"}
            subtitle={[MOVEMENT_LABELS[row.type] ?? row.type, row.warehouseName]
              .filter(Boolean)
              .join(" · ")}
            trail={
              <>
                <p
                  className={cn(
                    "text-[14px] font-semibold tabular-nums",
                    isIn ? "text-emerald-600" : "text-red-600",
                  )}
                >
                  {isIn ? "+" : "−"}
                  {Math.abs(row.quantity).toLocaleString()}
                </p>
                <p className="text-[12px] text-slate-500">{formatDate(row.createdAt)}</p>
              </>
            }
          />
        );
      })}
    </ul>
  );
}
