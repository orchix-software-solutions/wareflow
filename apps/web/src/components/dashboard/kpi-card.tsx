"use client";

import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, ChevronRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { sparkGeometry } from "./chart-colors";

const SPARK_W = 104;
const SPARK_H = 28;

function Sparkline({ values, color }: { values: number[]; color: string }) {
  const geometry = sparkGeometry(values, SPARK_W, SPARK_H);
  if (!geometry) return null;
  const gradientId = `spark-${color.replace("#", "")}`;

  return (
    <svg
      viewBox={`0 0 ${SPARK_W} ${SPARK_H}`}
      className="h-7 w-[104px] shrink-0"
      aria-hidden="true"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.22} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={geometry.area} fill={`url(#${gradientId})`} />
      <path
        d={geometry.line}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export interface KpiCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  /** Tailwind classes for the icon chip — tint belongs to the metric, not the data. */
  iconClassName: string;
  changePct?: number | null;
  changeSuffix?: string;
  spark?: { values: number[]; color: string };
  chip?: { label: string; tone: "warning" | "critical" };
  href?: string;
}

const CHIP_TONES = {
  warning: "bg-amber-50 text-amber-700",
  critical: "bg-red-50 text-red-700",
} as const;

export function KpiCard({
  label,
  value,
  icon: Icon,
  iconClassName,
  changePct,
  changeSuffix = "vs last period",
  spark,
  chip,
  href,
}: KpiCardProps) {
  const up = (changePct ?? 0) >= 0;
  const Trend = up ? ArrowUpRight : ArrowDownRight;
  // A flat all-equal series renders as a bare underline — noise, not signal.
  const showSpark = spark && spark.values.length > 1 && new Set(spark.values).size > 1;

  const footer =
    changePct != null ? (
      <span className="flex items-center gap-1 text-[12px]">
        <span
          className={cn(
            "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-semibold",
            up ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700",
          )}
        >
          <Trend className="h-3 w-3" />
          {Math.abs(changePct)}%
        </span>
        <span className="text-slate-400">{changeSuffix}</span>
      </span>
    ) : chip ? (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[12px] font-semibold",
          CHIP_TONES[chip.tone],
        )}
      >
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            chip.tone === "critical" ? "bg-red-500" : "bg-amber-500",
          )}
        />
        {chip.label}
      </span>
    ) : (
      <span className="text-[12px] text-slate-400">
        {spark ? "No activity this period" : "Nothing needs attention"}
      </span>
    );

  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
              iconClassName,
            )}
          >
            <Icon className="h-[18px] w-[18px]" />
          </span>
          <p className="text-[13px] font-medium leading-snug text-slate-500">{label}</p>
        </div>
        {href && (
          <ChevronRight className="mt-2 h-4 w-4 shrink-0 text-slate-300 transition-colors group-hover:text-brand-600" />
        )}
      </div>

      <p className="mt-2.5 truncate text-[26px] font-bold leading-none tracking-tight text-slate-900 tabular-nums">
        {value}
      </p>

      <div className="mt-auto flex items-end justify-between gap-3 pt-2.5">
        {footer}
        {showSpark && <Sparkline values={spark.values} color={spark.color} />}
      </div>
    </>
  );

  const className =
    "group flex h-full flex-col rounded-xl border border-slate-200 bg-white px-4 py-3.5 transition-colors";

  return href ? (
    <Link href={href} className={cn(className, "hover:border-brand-200 hover:shadow-sm")}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
