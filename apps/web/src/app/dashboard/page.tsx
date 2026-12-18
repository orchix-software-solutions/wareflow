"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  ClipboardList,
  Package,
  ShoppingCart,
  Table2,
} from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useCurrencyFormat } from "@/hooks/general";
import { useDashboardOverview } from "@/hooks/dashboard";
import { useAuthStore } from "@/store/use-auth-store";
import { DateRangePicker, type DateRange } from "@/components/common/date-range-picker";
import { ErrorState } from "@/components/common/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Select } from "@/components/ui/select";
import { Tooltip } from "@/components/ui/tooltip";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { DashboardCard, ViewAllLink } from "@/components/dashboard/panels";
import { StockDonut } from "@/components/dashboard/stock-donut";
import { TrendChart, TrendTable } from "@/components/dashboard/trend-chart";
import { LowStockTable, MovementsTable, TopProductsTable } from "@/components/dashboard/tables";
import { SERIES } from "@/components/dashboard/chart-colors";

const TREND_OPTIONS = [
  { label: "Last 3 months", value: "3" },
  { label: "Last 6 months", value: "6" },
  { label: "Last 12 months", value: "12" },
];

const DEFAULT_WINDOW_DAYS = 30;

function defaultRange(): DateRange {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - (DEFAULT_WINDOW_DAYS - 1));
  return { from, to };
}

/** YYYY-MM-DD in local time — the API treats both ends as inclusive calendar days. */
function toParam(date: Date | null): string | undefined {
  if (!date) return undefined;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-[104px] rounded-xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Skeleton className="h-[340px] rounded-xl xl:col-span-8" />
        <Skeleton className="h-[340px] rounded-xl xl:col-span-4" />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-[280px] rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const currency = useCurrencyFormat();

  const [range, setRange] = useState<DateRange>(defaultRange);
  const [months, setMonths] = useState(6);
  const [showTable, setShowTable] = useState(false);

  const headerActions = useMemo(
    () => (
      <DateRangePicker value={range} onChange={setRange} onReset={() => setRange(defaultRange())} />
    ),
    [range],
  );

  usePageHeader("Dashboard", "An overview of your warehouse operations", headerActions);
  useSeo(
    "Dashboard",
    "Monitor your warehouse operations, inventory levels, orders, and recent activity at a glance.",
  );

  const { data, isLoading, isError, isFetching, refetch } = useDashboardOverview({
    from: toParam(range.from),
    to: toParam(range.to),
    months,
  });

  if (isLoading || !data) {
    if (isError)
      return <ErrorState message="Could not load dashboard metrics." onRetry={() => refetch()} />;
    return <DashboardSkeleton />;
  }

  const periodLabel = `last ${data.range.days} days`;

  return (
    <div className={`flex flex-col gap-4 transition-opacity ${isFetching ? "opacity-60" : ""}`}>
      <div>
        <p className="text-[17px] font-semibold text-slate-800">
          {greeting()}, {user?.firstName ?? "there"} 👋
        </p>
        <p className="text-[14px] text-slate-500">
          Here&apos;s what&apos;s happening with your inventory today.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label={`Sales · ${periodLabel}`}
          value={currency.format(data.sales.value)}
          icon={ShoppingCart}
          iconClassName="bg-brand-50 text-brand-600"
          changePct={data.sales.changePct}
          spark={{ values: data.sales.spark, color: SERIES.primary }}
        />
        <KpiCard
          label={`Purchases · ${periodLabel}`}
          value={currency.format(data.purchases.value)}
          icon={Package}
          iconClassName="bg-orange-50 text-orange-600"
          changePct={data.purchases.changePct}
          spark={{ values: data.purchases.spark, color: SERIES.secondary }}
        />
        <KpiCard
          label="Open sales orders"
          value={String(data.openSalesOrders.count)}
          icon={ClipboardList}
          iconClassName="bg-emerald-50 text-emerald-600"
          chip={
            data.openSalesOrders.overdue > 0
              ? { label: `${data.openSalesOrders.overdue} overdue`, tone: "warning" }
              : undefined
          }
          href="/dashboard/sales/orders"
        />
        <KpiCard
          label="Low stock items"
          value={String(data.lowStock.count)}
          icon={AlertTriangle}
          iconClassName="bg-red-50 text-red-600"
          chip={
            data.lowStock.critical > 0
              ? { label: `${data.lowStock.critical} out of stock`, tone: "critical" }
              : data.lowStock.count > 0
                ? { label: "Below reorder level", tone: "warning" }
                : undefined
          }
          href="/dashboard/inventory/stock-overview"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <DashboardCard
          title="Sales vs purchases"
          description={`Committed order value, last ${data.trendMonths} months`}
          className="xl:col-span-8"
          action={
            <div className="flex shrink-0 items-center gap-2">
              <Tooltip content={showTable ? "Show as chart" : "Show as table"} side="bottom">
                <button
                  type="button"
                  onClick={() => setShowTable((v) => !v)}
                  aria-label={showTable ? "Show as chart" : "Show as table"}
                  className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                >
                  {showTable ? <BarChart3 className="h-4 w-4" /> : <Table2 className="h-4 w-4" />}
                </button>
              </Tooltip>
              <Select
                options={TREND_OPTIONS}
                value={String(months)}
                onValueChange={(value) => setMonths(Number(value))}
                className="h-9 w-[150px] text-[14px]"
              />
            </div>
          }
        >
          {showTable ? (
            <TrendTable data={data.monthly} formatCurrency={currency.format} />
          ) : (
            <TrendChart
              data={data.monthly}
              formatCurrency={currency.format}
              currencySymbol={currency.symbol}
            />
          )}
        </DashboardCard>

        <DashboardCard
          title="Current stock status"
          description={`${data.stockStatus.totalUnits.toLocaleString()} units on hand`}
          className="xl:col-span-4"
          bodyClassName="flex items-center"
        >
          <StockDonut status={data.stockStatus} />
        </DashboardCard>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <DashboardCard
          title="Top products"
          description={`By sales value, ${periodLabel}`}
          action={<ViewAllLink href="/dashboard/finished-goods" label="Products" />}
        >
          <TopProductsTable rows={data.topProducts} formatCurrency={currency.format} />
        </DashboardCard>

        <DashboardCard
          title="Low stock items"
          description="Items that need replenishment"
          action={<ViewAllLink href="/dashboard/inventory/stock-overview" />}
        >
          <LowStockTable rows={data.lowStockItems} />
        </DashboardCard>

        <DashboardCard
          title="Recent stock movements"
          description="Latest entries in the stock ledger"
          action={<ViewAllLink href="/dashboard/inventory/stock-movements" />}
        >
          <MovementsTable rows={data.recentMovements} />
        </DashboardCard>
      </div>
    </div>
  );
}
