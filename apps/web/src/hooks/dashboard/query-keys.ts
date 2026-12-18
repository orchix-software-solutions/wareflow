import type { DashboardParams } from "@/types/dashboard";

export const dashboardKeys = {
  all: ["dashboard"] as const,
  overview: (params: DashboardParams) => [...dashboardKeys.all, "overview", params] as const,
};

export function buildDashboardQuery(params: DashboardParams): string {
  const sp = new URLSearchParams();
  if (params.from) sp.set("from", params.from);
  if (params.to) sp.set("to", params.to);
  if (params.months) sp.set("months", String(params.months));
  const q = sp.toString();
  return q ? `?${q}` : "";
}
