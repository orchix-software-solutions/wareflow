"use client";

import { useCan } from "@/hooks/use-can";
import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useDebounce } from "@/hooks/use-debounce";
import { useUsers } from "@/hooks/users";
import { useAuthStore } from "@/store/use-auth-store";
import { PageToolbar } from "@/components/common/page-toolbar";
import { DataTable } from "@/components/common/data-table";
import type { Column } from "@/components/common/data-table";
import { EmptyState } from "@/components/common/empty-state";
import { ActionMenu } from "@/components/common/action-menu";
import { DateTimeCell } from "@/components/common/date-time-cell";
import { Button } from "@/components/ui/button";
import type { ManagedUser } from "@/types/users";
import { useRoleOptions } from "./_components/role-select-options";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const ALL = "all";

function UsersPageContent() {
  const router = useRouter();
  const { can } = useCan();
  const me = useAuthStore((s) => s.user);
  const roleOptions = useRoleOptions();
  const [search, setSearch] = useState("");
  const [roleId, setRoleId] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const debouncedSearch = useDebounce(search);

  const { data, isLoading } = useUsers({
    page,
    limit,
    search: debouncedSearch.trim() || undefined,
    roleId: roleId === ALL ? undefined : roleId,
    status: status === ALL ? undefined : (status as "active" | "inactive"),
  });

  const handleReset = () => {
    setSearch("");
    setRoleId(ALL);
    setStatus(ALL);
    setPage(1);
  };

  const dash = <span className="text-slate-400">—</span>;
  const columns: Column<ManagedUser>[] = [
    {
      id: "name",
      header: "Name",
      accessor: (row) => (
        <div className="flex flex-col">
          <span className="font-medium text-slate-900">
            {row.firstName} {row.lastName}
            {me?.id === row.id && <span className="ml-1.5 font-normal text-slate-500">(you)</span>}
          </span>
          <span className="text-[12px] text-slate-500">{row.email}</span>
        </div>
      ),
      isPrimary: true,
      minWidth: "220px",
    },
    {
      id: "role",
      header: "Role",
      accessor: (row) => (
        <span className="inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[12px] font-medium text-indigo-700">
          {row.role.name}
        </span>
      ),
      width: "140px",
    },
    {
      id: "status",
      header: "Status",
      accessor: (row) => (
        <span
          className={
            row.isActive
              ? "inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[12px] font-medium text-emerald-700"
              : "inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[12px] font-medium text-slate-500"
          }
        >
          {row.isActive ? "Active" : "Inactive"}
        </span>
      ),
      width: "100px",
    },
    {
      id: "lastLogin",
      header: "Last Login",
      accessor: (row) => (row.lastLoginAt ? <DateTimeCell date={row.lastLoginAt} /> : dash),
      hideOnMobile: true,
      width: "170px",
    },
    {
      id: "createdat",
      header: "Created At",
      accessor: (row) => <DateTimeCell date={row.createdAt} showTime={false} />,
      hideOnMobile: true,
      width: "120px",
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
                label: "Edit",
                icon: <Pencil />,
                hidden: !can("users.manage"),
                onClick: () => router.push(`/dashboard/users/${row.id}`),
              },
            ]}
          />
        </div>
      ),
      align: "right",
      width: "60px",
    },
  ];

  const hasQuery = Boolean(debouncedSearch.trim() || roleId !== ALL || status !== ALL);
  const emptyState = hasQuery ? (
    <EmptyState
      title="No Matching Users"
      description="Try adjusting your search or filters."
      action={
        <Button variant="outline" onClick={handleReset}>
          Reset Filters
        </Button>
      }
    />
  ) : (
    <EmptyState title="No Users Found" description="Add your first team member." />
  );

  usePageHeader("All Users", "Manage who can access your workspace.");
  useSeo("Users", "Manage users.");

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-end">
        {can("users.manage") && (
          <Button
            onClick={() => router.push("/dashboard/users/create")}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Add User
          </Button>
        )}
      </div>

      <PageToolbar
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search by name or email..."
        filters={[
          {
            id: "role",
            value: roleId,
            options: [{ label: "All Roles", value: ALL }, ...roleOptions],
          },
          {
            id: "status",
            value: status,
            options: [
              { label: "All Statuses", value: ALL },
              { label: "Active", value: "active" },
              { label: "Inactive", value: "inactive" },
            ],
          },
        ]}
        onFilterChange={(id, value) => {
          if (id === "role") setRoleId(value);
          else setStatus(value);
          setPage(1);
        }}
        onReset={handleReset}
      />

      <DataTable<ManagedUser>
        columns={columns}
        data={data?.data ?? []}
        getRowId={(row) => row.id}
        isLoading={isLoading}
        emptyState={emptyState}
        density="compact"
        bodyHeight="560px"
        pagination={{
          page,
          limit,
          total: data?.meta?.total ?? 0,
          pageSizeOptions: PAGE_SIZE_OPTIONS,
          onPageChange: setPage,
          onLimitChange: (l) => {
            setLimit(l);
            setPage(1);
          },
        }}
      />
    </div>
  );
}

export default function UsersPage() {
  return (
    <Suspense fallback={null}>
      <UsersPageContent />
    </Suspense>
  );
}
