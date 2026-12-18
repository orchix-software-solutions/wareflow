import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";
import type { DashboardOverview, DashboardParams } from "@/types/dashboard";
import { buildDashboardQuery, dashboardKeys } from "./query-keys";

export function useDashboardOverview(params: DashboardParams = {}) {
  return useQuery<DashboardOverview, ApiError>({
    queryKey: dashboardKeys.overview(params),
    queryFn: () =>
      apiClient.get<DashboardOverview>(`/dashboard/overview${buildDashboardQuery(params)}`),
    placeholderData: (previous) => previous,
  });
}
