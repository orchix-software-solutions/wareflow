import { useQuery } from "@tanstack/react-query";
import { apiClient, type ApiError } from "@/services/api-client";

/** Minimal unit shape needed to resolve/validate units during import/export. */
export interface UnitOption {
  id: string;
  name: string;
  shortCode: string;
  categoryId: string | null;
}

const PAGE_SIZE = 100; // list endpoint caps `limit` at 100
const MAX_PAGES = 100; // safety backstop (≤ 10k units)

/**
 * Every active unit across all categories — used to resolve unit names ↔ ids
 * (and validate category membership) during spec-field import/export.
 * Pages through the existing `/products/units` list (which caps `limit` at
 * 100) so all units are loaded no matter how many exist.
 */
export function useActiveUnits(enabled = true) {
  return useQuery<UnitOption[], ApiError>({
    queryKey: ["units", "active-all"] as const,
    enabled,
    queryFn: async () => {
      const all: UnitOption[] = [];
      for (let page = 1; page <= MAX_PAGES; page += 1) {
        const res = await apiClient.get<{ data: UnitOption[]; meta: { hasMore?: boolean } }>(
          `/products/units?status=active&limit=${PAGE_SIZE}&sort=name&order=asc&page=${page}`,
        );
        all.push(...res.data);
        if (res.data.length < PAGE_SIZE || !res.meta?.hasMore) break;
      }
      return all;
    },
  });
}
