"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePathname } from "next/navigation";
import { isPermission, type Permission } from "@wareflow/shared";
import { apiClient } from "@/services/api-client";
import { useAuthStore } from "@/store/use-auth-store";
import type { AuthUser } from "@/types/auth";
import type { NavGroup, SidebarConfig } from "@/types/nav";
import { SIDEBAR_CONFIG } from "@/config/nav";

/**
 * Cosmetic permission check (the server is the real lock). Sessions persisted before RBAC
 * have no `permissions`: treated as unknown, so everything shows until /auth/me fills them in.
 */
export function useCan() {
  const permissions = useAuthStore((s) => s.user?.permissions);
  const can = (permission: Permission | Permission[]) => {
    if (!permissions) return true;
    return (Array.isArray(permission) ? permission : [permission]).some((p) =>
      permissions.includes(p),
    );
  };
  return { can };
}

/** Keeps the stored user (and permissions) fresh: on mount, window focus and every 60s. */
export function useSyncMe() {
  const hasToken = useAuthStore((s) => !!s.accessToken);
  const { data } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: () => apiClient.get<AuthUser>("/auth/me"),
    enabled: hasToken,
    refetchOnWindowFocus: true,
    refetchInterval: 60_000,
    staleTime: 0,
  });
  useEffect(() => {
    if (data) useAuthStore.setState({ user: data });
  }, [data]);
}

/** Sidebar config with items the user cannot view removed (and empty parent groups). */
export function useVisibleNav(config: SidebarConfig = SIDEBAR_CONFIG): SidebarConfig {
  const { can } = useCan();
  const groups: NavGroup[] = config.groups
    .map((g) => ({
      ...g,
      items: g.items
        .map((item) =>
          item.children
            ? { ...item, children: item.children.filter((c) => !c.permission || can(c.permission)) }
            : item,
        )
        .filter((item) =>
          item.children ? item.children.length > 0 : !item.permission || can(item.permission),
        ),
    }))
    .filter((g) => g.items.length > 0);
  return { groups };
}

/** Permission needed to view a dashboard path: longest matching nav href, with explicit overrides. */
export function permissionForPath(pathname: string): Permission | undefined {
  if (pathname.startsWith("/dashboard/settings")) return "settings.view";
  if (pathname.startsWith("/dashboard/users/roles")) return "roles.view";
  if (pathname.startsWith("/dashboard/users")) return "users.view";
  let best: { len: number; p?: Permission } = { len: -1 };
  const visit = (href: string | undefined, p: Permission | undefined) => {
    if (!href || !p) return;
    const match =
      href === "/dashboard"
        ? pathname === href
        : pathname === href || pathname.startsWith(href + "/");
    if (match && href.length > best.len) best = { len: href.length, p };
  };
  for (const g of SIDEBAR_CONFIG.groups)
    for (const item of g.items) {
      visit(item.href, item.permission);
      item.children?.forEach((c) => visit(c.href, c.permission));
    }
  if (best.p) return best.p;
  if (pathname.startsWith("/dashboard/products")) return "products.view"; // product-types, unit-categories, /products/[id]
  return undefined;
}

export function useRoutePermission() {
  const pathname = usePathname();
  const { can } = useCan();
  const view = permissionForPath(pathname);
  // /create and /edit pages need the matching action permission, not just view.
  const action = /\/create$/.test(pathname) ? "create" : /\/edit$/.test(pathname) ? "edit" : null;
  const candidate = action && view ? `${view.split(".")[0]}.${action}` : null;
  // Users & roles: adding needs .manage; a user's edit page needs users.manage (it's all actions).
  const managed = /^\/dashboard\/users\/roles\/create$/.test(pathname)
    ? "roles.manage"
    : /^\/dashboard\/users\/(create|[0-9a-f-]{36})$/.test(pathname)
      ? "users.manage"
      : null;
  const required = managed ?? (candidate && isPermission(candidate) ? candidate : view);
  return { allowed: !required || can(required) };
}
