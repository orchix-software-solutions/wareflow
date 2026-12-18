"use client";

import type { Permission } from "@wareflow/shared";
import { useCan } from "@/hooks/use-can";

/** Renders children only when the user has the permission (array = any-of). */
export function Can({
  permission,
  children,
  fallback = null,
}: {
  permission: Permission | Permission[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  return <>{useCan().can(permission) ? children : fallback}</>;
}
