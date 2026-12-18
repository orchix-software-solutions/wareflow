"use client";

import { useState } from "react";
import type { DashboardStockStatus } from "@/types/dashboard";
import { STATUS } from "./chart-colors";

const SIZE = 180;
const STROKE = 22;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP = 3; // surface gap between segments, in path units

interface Segment {
  key: string;
  label: string;
  color: string;
  units: number;
  productCount: number;
}

/**
 * Part-to-whole of units on hand. Red↔green are in the CVD warn band, so every
 * segment is also named in the legend beside its value — never color alone.
 */
export function StockDonut({ status }: { status: DashboardStockStatus }) {
  const [hovered, setHovered] = useState<string | null>(null);

  const segments: Segment[] = [
    {
      key: "in",
      label: "In Stock",
      color: STATUS.inStock,
      units: status.inStock.units,
      productCount: status.inStock.productCount,
    },
    {
      key: "low",
      label: "Low Stock",
      color: STATUS.lowStock,
      units: status.lowStock.units,
      productCount: status.lowStock.productCount,
    },
    {
      key: "out",
      label: "Out of Stock",
      color: STATUS.outOfStock,
      units: status.outOfStock.units,
      productCount: status.outOfStock.productCount,
    },
  ];

  const total = status.totalUnits;
  const active = segments.find((s) => s.key === hovered);

  if (total === 0) {
    return (
      <p className="py-12 text-center text-[14px] text-slate-400">
        No tracked stock yet — add products with opening stock to see this breakdown.
      </p>
    );
  }

  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-center">
      <div className="relative shrink-0" style={{ width: SIZE, height: SIZE }}>
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="h-full w-full -rotate-90"
          role="img"
          aria-label={`Stock status: ${segments.map((s) => `${s.label} ${s.units} units`).join(", ")}`}
        >
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="#f1f5f9"
            strokeWidth={STROKE}
          />
          {segments.map((segment) => {
            if (segment.units <= 0) return null;
            const length = (segment.units / total) * CIRCUMFERENCE;
            const dash = Math.max(1, length - GAP);
            const circle = (
              <circle
                key={segment.key}
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                fill="none"
                stroke={segment.color}
                strokeWidth={hovered === segment.key ? STROKE + 4 : STROKE}
                strokeDasharray={`${dash} ${CIRCUMFERENCE - dash}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
                className="cursor-pointer transition-[stroke-width] duration-150"
                onMouseEnter={() => setHovered(segment.key)}
                onMouseLeave={() => setHovered(null)}
              />
            );
            offset += length;
            return circle;
          })}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <p className="text-[26px] font-bold leading-none tracking-tight text-slate-900">
            {(active ? active.units : total).toLocaleString()}
          </p>
          <p className="mt-1 text-[12px] font-medium text-slate-500">
            {active ? active.label : "Total Units"}
          </p>
        </div>
      </div>

      <ul className="flex w-full flex-col gap-3 sm:w-auto sm:min-w-[150px]">
        {segments.map((segment) => {
          const pct = total > 0 ? Math.round((segment.units / total) * 100) : 0;
          return (
            <li
              key={segment.key}
              className="flex cursor-default items-start gap-2"
              onMouseEnter={() => setHovered(segment.key)}
              onMouseLeave={() => setHovered(null)}
            >
              <span
                className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: segment.color }}
              />
              <span className="min-w-0">
                <span className="block text-[13px] font-medium text-slate-600">
                  {segment.label}
                </span>
                <span className="block text-[14px] font-semibold tabular-nums text-slate-900">
                  {segment.units.toLocaleString()}{" "}
                  <span className="font-normal text-slate-400">({pct}%)</span>
                </span>
                <span className="block text-[12px] text-slate-400">
                  {segment.productCount} {segment.productCount === 1 ? "product" : "products"}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
