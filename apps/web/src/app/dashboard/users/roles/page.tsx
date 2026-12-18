"use client";

import { useState } from "react";
import { useCan } from "@/hooks/use-can";
import { useRouter } from "next/navigation";
import { Lock, Plus, Pencil } from "lucide-react";
import { OWNER_ROLE_NAME } from "@wareflow/shared";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useRoles } from "@/hooks/roles";
import { DataTable } from "@/components/common/data-table";
import type { Column } from "@/components/common/data-table";
import { EmptyState } from "@/components/common/empty-state";
import { ActionMenu } from "@/components/common/action-menu";
import { Button } from "@/components/ui/button";
import type { Role } from "@/types/roles";

export default function RolesPage() {
  const router = useRouter();
  const { can } = useCan();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const { data, isLoading } = useRoles();
  usePageHeader("Roles", "Control what each role can see and do.");
  useSeo("Roles", "Manage roles and permissions.");

  const isOwner = (r: Role) => r.isSystem && r.name === OWNER_ROLE_NAME;

  const columns: Column<Role>[] = [
    {
      id: "name",
      header: "Name",
      accessor: (row) => (
        <span className="inline-flex items-center gap-1.5 font-medium text-slate-900">
          {isOwner(row) && <Lock className="h-3.5 w-3.5 text-slate-500" />}
          {row.name}
        </span>
      ),
      isPrimary: true,
      minWidth: "160px",
    },
    {
      id: "description",
      header: "Description",
      accessor: (row) =>
        isOwner(row) ? (
          <span className="text-slate-600">All permissions</span>
        ) : row.description ? (
          <span className="text-slate-600">{row.description}</span>
        ) : (
          <span className="text-slate-400">—</span>
        ),
      hideOnMobile: true,
      minWidth: "240px",
    },
    {
      id: "users",
      header: "Users",
      accessor: (row) => <span className="text-slate-600">{row.userCount}</span>,
      width: "90px",
    },
    {
      id: "actions",
      header: "",
      accessor: (row) => (
        <div className="flex justify-end">
          <ActionMenu
            items={[
              {
                id: "edit",
                label: isOwner(row) ? "View" : "Edit",
                icon: <Pencil />,
                onClick: () => router.push(`/dashboard/users/roles/${row.id}`),
              },
            ]}
          />
        </div>
      ),
      align: "right",
      width: "60px",
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-end">
        {can("roles.manage") && (
          <Button
            onClick={() => router.push("/dashboard/users/roles/create")}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            New Role
          </Button>
        )}
      </div>
      <DataTable<Role>
        columns={columns}
        // Roles are few and fetched in one call (role pickers need them all), so page here.
        data={(data ?? []).slice((page - 1) * limit, page * limit)}
        getRowId={(row) => row.id}
        pagination={{
          page,
          limit,
          total: data?.length ?? 0,
          onPageChange: setPage,
          onLimitChange: (l) => {
            setLimit(l);
            setPage(1);
          },
        }}
        isLoading={isLoading}
        emptyState={<EmptyState title="No Roles Found" description="Create your first role." />}
        density="compact"
        bodyHeight="560px"
      />
    </div>
  );
}
