"use client";

import { Can } from "@/components/common/can";
import { useCan } from "@/hooks/use-can";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Plus, Eye, Pencil, Trash2 } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useDebounce } from "@/hooks/use-debounce";
import { useWarehouses, useDeleteWarehouse } from "@/hooks/warehouses";
import { PageToolbar } from "@/components/common/page-toolbar";
import { DataTable } from "@/components/common/data-table";
import type { Column } from "@/components/common/data-table";
import { EmptyState } from "@/components/common/empty-state";
import { ActionMenu } from "@/components/common/action-menu";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { FilterDrawer, countActiveFilters } from "@/components/common/filter-drawer";
import { DateTimeCell } from "@/components/common/date-time-cell";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";
import type { Warehouse, WarehouseStatus } from "@/types/warehouse";

const DEFAULT_PAGE_SIZE = 50;
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const SORT_FIELDS = ["name", "code", "status", "updatedat"] as const;
type SortField = (typeof SORT_FIELDS)[number];
const DEFAULT_SORT: SortField = "name";

function exportToCsv(rows: Warehouse[]) {
  const header = [
    "Warehouse Name",
    "Code",
    "Contact Person",
    "Phone",
    "City",
    "Products",
    "Status",
    "Updated At",
  ];
  const body = rows.map((w) => [
    w.name,
    w.code ?? "",
    w.contactPerson ?? "",
    w.phone ?? "",
    w.city ?? "",
    String(w.productsCount),
    w.status,
    w.updatedAt,
  ]);
  const csv = [header, ...body]
    .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "warehouses.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function parsePositiveInt(value: string | null, fallback: number): number {
  const n = Number(value);
  return value && Number.isFinite(n) && n > 0 ? Math.trunc(n) : fallback;
}

function WarehousesPageContent() {
  const { can } = useCan();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const [filterValues, setFilterValues] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
    const status = searchParams.get("status");
    if (status) initial.status = [status];
    return initial;
  });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortBy, setSortBy] = useState<SortField>(() => {
    const raw = searchParams.get("sortby");
    return raw && (SORT_FIELDS as readonly string[]).includes(raw)
      ? (raw as SortField)
      : DEFAULT_SORT;
  });
  const [order, setOrder] = useState<"asc" | "desc">(() =>
    searchParams.get("order") === "desc" ? "desc" : "asc",
  );
  const [page, setPage] = useState(() => parsePositiveInt(searchParams.get("page"), 1));
  const [limit, setLimit] = useState(() =>
    parsePositiveInt(searchParams.get("limit"), DEFAULT_PAGE_SIZE),
  );
  const [selectedRowIds, setSelectedRowIds] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<Warehouse | null>(null);

  const debouncedSearch = useDebounce(search);
  const statusFilter = filterValues.status?.[0] ?? "";

  const deleteWarehouse = useDeleteWarehouse();

  const { data, isLoading } = useWarehouses({
    page,
    limit,
    search: debouncedSearch.trim() || undefined,
    status: (statusFilter as WarehouseStatus) || undefined,
    sortby: sortBy,
    order,
  });

  const rows = data?.data ?? [];
  const total = data?.meta?.total ?? 0;

  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    syncTimeoutRef.current = setTimeout(() => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter) params.set("status", statusFilter);
      if (page > 1) params.set("page", String(page));
      if (limit !== DEFAULT_PAGE_SIZE) params.set("limit", String(limit));
      if (sortBy !== DEFAULT_SORT) params.set("sortby", sortBy);
      if (order !== "asc") params.set("order", order);

      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    }, 300);
    return () => {
      if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    };
  }, [search, statusFilter, page, limit, sortBy, order, pathname, router]);

  const filterGroups = [
    {
      id: "status",
      label: "Status",
      type: "single" as const,
      options: [
        { label: "Active", value: "active" },
        { label: "Inactive", value: "inactive" },
      ],
    },
  ];

  const handleReset = () => {
    setSearch("");
    setFilterValues({});
    setSortBy(DEFAULT_SORT);
    setOrder("asc");
    setPage(1);
    setLimit(DEFAULT_PAGE_SIZE);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    try {
      await deleteWarehouse.mutateAsync(target.id);
      toast.success({
        title: "Warehouse Deleted",
        description: `"${target.name}" has been removed.`,
      });
      setDeleteTarget(null);
    } catch (error) {
      toast.error({
        title: "Could Not Delete Warehouse",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const columns: Column<Warehouse>[] = [
    {
      id: "name",
      header: "Warehouse Name",
      accessor: (row) => <span className="font-medium text-slate-900">{row.name}</span>,
      sortable: true,
      isPrimary: true,
      minWidth: "180px",
    },
    {
      id: "code",
      header: "Code",
      accessor: (row) =>
        row.code ? (
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[12px] font-medium text-slate-700">
            {row.code}
          </span>
        ) : (
          <span className="text-slate-400">—</span>
        ),
      sortable: true,
      width: "100px",
    },
    {
      id: "contactPerson",
      header: "Contact Person",
      accessor: (row) => row.contactPerson ?? <span className="text-slate-400">—</span>,
      hideOnMobile: true,
      minWidth: "150px",
    },
    {
      id: "phone",
      header: "Phone",
      accessor: (row) => row.phone ?? <span className="text-slate-400">—</span>,
      hideOnMobile: true,
      minWidth: "150px",
    },
    {
      id: "city",
      header: "City",
      accessor: (row) => row.city ?? <span className="text-slate-400">—</span>,
      minWidth: "120px",
    },
    {
      id: "products",
      header: "Products",
      accessor: (row) => row.productsCount,
      align: "right",
      width: "100px",
    },
    {
      id: "status",
      header: "Status",
      accessor: (row) => <StatusBadge status={row.status} />,
      sortable: true,
      width: "110px",
    },
    {
      id: "updatedat",
      header: "Updated At",
      accessor: (row) => <DateTimeCell date={row.updatedAt} showTime={false} />,
      sortable: true,
      hideOnMobile: true,
      width: "130px",
    },
    {
      id: "actions",
      header: "",
      accessor: (row) => (
        <div className="flex justify-end">
          <ActionMenu
            items={[
              {
                id: "view",
                label: "View",
                icon: <Eye />,
                onClick: () => router.push(`/dashboard/warehouses/${row.id}`),
              },
              {
                id: "edit",
                label: "Edit",
                hidden: !can("warehouses.edit"),
                icon: <Pencil />,
                onClick: () => router.push(`/dashboard/warehouses/${row.id}/edit`),
              },
              {
                id: "delete",
                label: "Delete",
                hidden: !can("warehouses.delete"),
                icon: <Trash2 />,
                destructive: true,
                separatorBefore: true,
                onClick: () => setDeleteTarget(row),
              },
            ]}
          />
        </div>
      ),
      align: "right",
      width: "60px",
    },
  ];

  const hasActiveQuery = Boolean(debouncedSearch.trim() || statusFilter);
  const emptyState = hasActiveQuery ? (
    <EmptyState
      title="No Matching Warehouses"
      description="Try adjusting your search or filters."
      action={
        <Button variant="outline" onClick={handleReset}>
          Reset Filters
        </Button>
      }
    />
  ) : (
    <EmptyState
      title="No Warehouses Found"
      description="Add your first warehouse to start managing storage locations."
      action={
        <Can permission="warehouses.create">
          <Button
            onClick={() => router.push("/dashboard/warehouses/create")}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Add Warehouse
          </Button>
        </Can>
      }
    />
  );

  usePageHeader("Warehouses", "Manage your physical storage locations.");
  useSeo("Warehouses", "Manage the warehouses used to store and fulfill your inventory.");

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-end">
        <Can permission="warehouses.create">
          <Button
            onClick={() => router.push("/dashboard/warehouses/create")}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Add Warehouse
          </Button>
        </Can>
      </div>

      <PageToolbar
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search warehouses..."
        onOpenFilters={() => setFiltersOpen(true)}
        activeFilterCount={countActiveFilters(filterValues)}
        onReset={handleReset}
        onExport={() => exportToCsv(rows)}
      />

      <FilterDrawer
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        title="Filter Warehouses"
        description="Narrow down warehouses by status."
        groups={filterGroups}
        values={filterValues}
        onChange={(values) => {
          setFilterValues(values);
          setPage(1);
        }}
        onReset={() => {
          setFilterValues({});
          setPage(1);
        }}
      />

      <DataTable<Warehouse>
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        isLoading={isLoading}
        emptyState={emptyState}
        density="compact"
        bodyHeight="560px"
        selectable
        selectedRowIds={selectedRowIds}
        onSelectedRowIdsChange={setSelectedRowIds}
        sorting={{
          sortBy,
          order,
          onSortChange: (id, o) => {
            setSortBy(id as SortField);
            setOrder(o);
            setPage(1);
          },
        }}
        pagination={{
          page,
          limit,
          total,
          pageSizeOptions: PAGE_SIZE_OPTIONS,
          onPageChange: setPage,
          onLimitChange: (l) => {
            setLimit(l);
            setPage(1);
          },
        }}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Warehouse"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        warning="Products assigned to this warehouse will need to be reassigned."
        variant="destructive"
        confirmLabel="Delete"
        loading={deleteWarehouse.isPending}
        onConfirm={handleDelete}
      />
    </div>
  );
}

export default function WarehousesPage() {
  return (
    <Suspense fallback={null}>
      <WarehousesPageContent />
    </Suspense>
  );
}
