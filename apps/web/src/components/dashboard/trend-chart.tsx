"use client";

import { useState } from "react";
import type { DashboardMonth } from "@/types/dashboard";
import { AXIS_TEXT, GRID, SERIES, barPath, compactNumber, niceMax } from "./chart-colors";

const W = 720;
const H = 260;
const PAD = { top: 12, right: 8, bottom: 30, left: 60 };
const PLOT_W = W - PAD.left - PAD.right;
const PLOT_H = H - PAD.top - PAD.bottom;
const TICKS = 4;
const BAR_GAP = 2; // surface gap between the two bars of a month

interface TrendChartProps {
  data: DashboardMonth[];
  formatCurrency: (value: number) => string;
  currencySymbol: string;
}

/** Sales vs purchases by month — grouped columns on a single value axis. */
export function TrendChart({ data, formatCurrency, currencySymbol }: TrendChartProps) {
  const [hovered, setHovered] = useState<number | null>(null);

  const peak = Math.max(0, ...data.flatMap((d) => [d.sales, d.purchases]));
  if (peak === 0) {
    return (
      <div className="flex h-[220px] items-center justify-center text-[14px] text-slate-400">
        No sales or purchase activity in the last {data.length} months.
      </div>
    );
  }

  const max = niceMax(peak);
  const band = PLOT_W / data.length;
  const barW = Math.min(26, (band - BAR_GAP) / 2 - 10);
  const y = (value: number) => PAD.top + PLOT_H - (value / max) * PLOT_H;
  const bandCenter = (i: number) => PAD.left + band * i + band / 2;
  const active = hovered != null ? data[hovered] : null;

  return (
    <div className="relative">
      <div className="mb-3 flex items-center gap-4">
        {(
          [
            ["Sales", SERIES.primary],
            ["Purchases", SERIES.secondary],
          ] as const
        ).map(([label, color]) => (
          <span key={label} className="flex items-center gap-1.5 text-[13px] text-slate-600">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
            {label}
          </span>
        ))}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Sales and purchases by month for the last ${data.length} months`}
      >
        {Array.from({ length: TICKS + 1 }, (_, i) => {
          const value = (max / TICKS) * i;
          const ty = y(value);
          return (
            <g key={i}>
              <line
                x1={PAD.left}
                x2={W - PAD.right}
                y1={ty}
                y2={ty}
                stroke={GRID}
                strokeWidth={1}
              />
              <text
                x={PAD.left - 10}
                y={ty + 4}
                textAnchor="end"
                fontSize={13}
                fill={AXIS_TEXT}
                className="tabular-nums"
              >
                {i === 0 ? "0" : `${currencySymbol}${compactNumber(value)}`}
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const center = bandCenter(i);
          const salesX = center - barW - BAR_GAP / 2;
          const purchasesX = center + BAR_GAP / 2;
          return (
            <g key={d.month}>
              {hovered === i && (
                <rect
                  x={PAD.left + band * i}
                  y={PAD.top}
                  width={band}
                  height={PLOT_H}
                  fill="#f8fafc"
                />
              )}
              {d.sales > 0 && (
                <path
                  d={barPath(salesX, y(d.sales), barW, PAD.top + PLOT_H - y(d.sales))}
                  fill={SERIES.primary}
                />
              )}
              {d.purchases > 0 && (
                <path
                  d={barPath(purchasesX, y(d.purchases), barW, PAD.top + PLOT_H - y(d.purchases))}
                  fill={SERIES.secondary}
                />
              )}
              <text
                x={center}
                y={H - 10}
                textAnchor="middle"
                fontSize={13}
                fill={hovered === i ? "#0f172a" : AXIS_TEXT}
              >
                {d.label}
              </text>
              <rect
                x={PAD.left + band * i}
                y={PAD.top}
                width={band}
                height={PLOT_H}
                fill="transparent"
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
              />
            </g>
          );
        })}

        <line
          x1={PAD.left}
          x2={W - PAD.right}
          y1={PAD.top + PLOT_H}
          y2={PAD.top + PLOT_H}
          stroke={GRID}
          strokeWidth={1}
        />
      </svg>

      {active && hovered != null && (
        <div
          className="pointer-events-none absolute top-8 z-10 -translate-x-1/2 rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-lg"
          style={{ left: `${(bandCenter(hovered) / W) * 100}%` }}
        >
          <p className="text-[13px] font-semibold text-slate-900">{active.month}</p>
          <p className="mt-1 flex items-center gap-1.5 whitespace-nowrap text-[13px] text-slate-600">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: SERIES.primary }} />
            Sales
            <span className="ml-auto pl-3 font-semibold tabular-nums text-slate-900">
              {formatCurrency(active.sales)}
            </span>
          </p>
          <p className="flex items-center gap-1.5 whitespace-nowrap text-[13px] text-slate-600">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: SERIES.secondary }} />
            Purchases
            <span className="ml-auto pl-3 font-semibold tabular-nums text-slate-900">
              {formatCurrency(active.purchases)}
            </span>
          </p>
        </div>
      )}
    </div>
  );
}

/** Same numbers as the chart, for screen readers and anyone who wants the values. */
export function TrendTable({
  data,
  formatCurrency,
}: {
  data: DashboardMonth[];
  formatCurrency: (value: number) => string;
}) {
  return (
    <table className="w-full text-[14px]">
      <thead>
        <tr className="border-b border-slate-200 text-left text-[13px] font-medium text-slate-500">
          <th className="py-2">Month</th>
          <th className="py-2 text-right">Sales</th>
          <th className="py-2 text-right">Purchases</th>
        </tr>
      </thead>
      <tbody>
        {data.map((d) => (
          <tr key={d.month} className="border-b border-slate-100 last:border-0">
            <td className="py-2 text-slate-700">{d.month}</td>
            <td className="py-2 text-right tabular-nums text-slate-900">
              {formatCurrency(d.sales)}
            </td>
            <td className="py-2 text-right tabular-nums text-slate-900">
              {formatCurrency(d.purchases)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
