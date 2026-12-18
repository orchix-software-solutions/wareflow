import * as repo from "./dashboard.repository";
import type { DashboardOverview, StockStatusBucket } from "./dashboard.types";
import type { DashboardQuery } from "./dashboard.validator";

const DEFAULT_WINDOW_DAYS = 30;
const DEFAULT_TREND_MONTHS = 6;
const TOP_PRODUCTS = 5;
const LOW_STOCK_ROWS = 5;
const RECENT_MOVEMENTS = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Stock-out movements are stored as negative quantities in the ledger. */
const isOutbound = (quantity: number) => quantity < 0;

function startOfDay(d: Date): Date {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function addDays(d: Date, days: number): Date {
  return new Date(d.getTime() + days * DAY_MS);
}

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function startOfMonth(monthsAgo: number): Date {
  const d = new Date();
  d.setMonth(d.getMonth() - monthsAgo, 1);
  d.setHours(0, 0, 0, 0);
  return d;
}

function changePct(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

/** One point per day across the range so the sparkline keeps a constant time base. */
function sparkSeries(daily: Map<string, number>, from: Date, days: number): number[] {
  return Array.from({ length: days }, (_, i) => daily.get(dayKey(addDays(from, i))) ?? 0);
}

function monthKeys(months: number): Array<{ month: string; label: string }> {
  return Array.from({ length: months }, (_, i) => {
    const d = startOfMonth(months - 1 - i);
    return {
      month: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: d.toLocaleString("en-US", { month: "short" }),
    };
  });
}

const EMPTY_BUCKET: StockStatusBucket = { productCount: 0, units: 0 };

export async function getDashboardOverview(query: DashboardQuery = {}): Promise<DashboardOverview> {
  const trendMonths = query.months ?? DEFAULT_TREND_MONTHS;

  // The window is [from, toExclusive): `to` is an inclusive calendar day from the UI.
  const toExclusive = addDays(startOfDay(query.to ?? new Date()), 1);
  const from = startOfDay(query.from ?? addDays(toExclusive, -DEFAULT_WINDOW_DAYS));
  const days = Math.max(1, Math.round((toExclusive.getTime() - from.getTime()) / DAY_MS));
  const previousFrom = addDays(from, -days);
  const trendStart = startOfMonth(trendMonths - 1);

  const [
    sales,
    previousSales,
    purchases,
    previousPurchases,
    dailySales,
    dailyPurchases,
    salesByMonth,
    purchasesByMonth,
    pipeline,
    openSalesOrders,
    topProducts,
    stockBuckets,
    lowStockItems,
    recentMovements,
  ] = await Promise.all([
    repo.sumSales(from, toExclusive),
    repo.sumSales(previousFrom, from),
    repo.sumPurchases(from, toExclusive),
    repo.sumPurchases(previousFrom, from),
    repo.dailySales(from, toExclusive),
    repo.dailyPurchases(from, toExclusive),
    repo.monthlySales(trendStart),
    repo.monthlyPurchases(trendStart),
    repo.salesPipeline(),
    repo.countOpenSalesOrders(),
    repo.topProducts(from, toExclusive, TOP_PRODUCTS),
    repo.stockStatus(),
    repo.lowStockProducts(LOW_STOCK_ROWS),
    repo.recentMovements(RECENT_MOVEMENTS),
  ]);

  const bucket = (name: "in_stock" | "low_stock" | "out_of_stock"): StockStatusBucket => {
    const row = stockBuckets.find((b) => b.bucket === name);
    return row ? { productCount: row.productCount, units: row.units } : EMPTY_BUCKET;
  };
  const inStock = bucket("in_stock");
  const lowStock = bucket("low_stock");
  const outOfStock = bucket("out_of_stock");

  return {
    range: { from: from.toISOString(), to: addDays(toExclusive, -1).toISOString(), days },
    sales: {
      value: sales.value,
      orderCount: sales.count,
      changePct: changePct(sales.value, previousSales.value),
      spark: sparkSeries(dailySales, from, days),
    },
    purchases: {
      value: purchases.value,
      orderCount: purchases.count,
      changePct: changePct(purchases.value, previousPurchases.value),
      spark: sparkSeries(dailyPurchases, from, days),
    },
    openSalesOrders: { count: openSalesOrders.open, overdue: openSalesOrders.overdue },
    lowStock: {
      count: lowStock.productCount + outOfStock.productCount,
      critical: outOfStock.productCount,
    },
    stockStatus: {
      inStock,
      lowStock,
      outOfStock,
      totalUnits: inStock.units + lowStock.units + outOfStock.units,
    },
    trendMonths,
    monthly: monthKeys(trendMonths).map(({ month, label }) => ({
      month,
      label,
      sales: salesByMonth.get(month) ?? 0,
      purchases: purchasesByMonth.get(month) ?? 0,
    })),
    pipeline,
    topProducts,
    lowStockItems,
    recentMovements: recentMovements.map((m) => ({
      ...m,
      direction: isOutbound(m.quantity) ? ("out" as const) : ("in" as const),
      createdAt: m.createdAt.toISOString(),
    })),
  };
}
