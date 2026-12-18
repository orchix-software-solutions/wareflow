"use client";

import { use } from "react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useRole } from "@/hooks/roles";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import { ErrorState } from "@/components/common/error-state";
import { RoleEditor } from "../../_components/role-editor";

export default function EditRolePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  usePageHeader("Edit Role", "Update this role's permissions.");
  useSeo("Edit Role", "Edit a role.");
  const { data: role, isLoading, error, refetch } = useRole(id);
  if (isLoading) return <FullPageSpinner />;
  if (error || !role)
    return <ErrorState title="Role not found" message={error?.message} onRetry={() => refetch()} />;
  return <RoleEditor key={role.id + role.permissions.join()} role={role} />;
}
