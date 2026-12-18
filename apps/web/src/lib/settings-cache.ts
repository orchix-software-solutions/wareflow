/**
 * Generic localStorage cache for settings-style queries.
 *
 * Lets settings-driven UI (SEO metadata, page header, document title, meta
 * description) render immediately from the last known values on application
 * startup, while React Query revalidates in the background. React Query remains
 * the single source of truth — localStorage is only a hydration mirror, never a
 * second copy of application state.
 *
 * Reusable for any future settings query: pick a stable key via
 * `settingsCacheKey(...)` and wire `readSettingsCache` into the query's
 * `initialData` and `writeSettingsCache` into its `queryFn` / mutation success.
 */

const CACHE_PREFIX = "wareflow:settings:";

/** Namespaced localStorage key for a settings query, e.g. "wareflow:settings:general". */
export function settingsCacheKey(name: string): string {
  return `${CACHE_PREFIX}${name}`;
}

/** Reads and parses a cached value; returns undefined when absent, unparsable, or on the server. */
export function readSettingsCache<T>(key: string): T | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Persists `value` only when it differs from what is already stored, so
 * unchanged API responses never trigger a localStorage write.
 */
export function writeSettingsCache<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    const next = JSON.stringify(value);
    if (window.localStorage.getItem(key) === next) return;
    window.localStorage.setItem(key, next);
  } catch {
    // Best-effort cache — ignore serialization / quota errors.
  }
}

/**
 * Drops every per-organization value this browser mirrors (settings + inbox "seen"),
 * so signing in as a different organization never shows the previous one's data.
 */
export function clearTenantCaches(): void {
  if (typeof window === "undefined") return;
  for (const key of Object.keys(window.localStorage)) {
    if (key.startsWith("wareflow:settings:") || key === "wareflow-inbox-seen") {
      window.localStorage.removeItem(key);
    }
  }
}
