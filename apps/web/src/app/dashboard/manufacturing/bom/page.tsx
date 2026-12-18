"use client";

import { Can } from "@/components/common/can";
import { useCan } from "@/hooks/use-can";
import { Suspense, useRef, useEffect, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useDebounce } from "@/hooks/use-debounce";
import { useBoms, useDeleteBom } from "@/hooks/bom";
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
import type { Bom, BomStatus } from "@/types/bom";

const DEFAULT_PAGE_SIZE = 50;
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const SORT_FIELDS = ["bomnumber", "version", "status", "createdat", "updatedat"] as const;
type SortField = (typeof SORT_FIELDS)[number];
const DEFAULT_SORT: SortField = "createdat";

function parsePositiveInt(value: string | null, fallback: number): number {
  const n = Number(value);
  return value && Number.isFinite(n) && n > 0 ? Math.trunc(n) : fallback;
}

function BomListPageContent() {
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
    searchParams.get("order") === "asc" ? "asc" : "desc",
  );
  const [page, setPage] = useState(() => parsePositiveInt(searchParams.get("page"), 1));
  const [limit, setLimit] = useState(() =>
    parsePositiveInt(searchParams.get("limit"), DEFAULT_PAGE_SIZE),
  );
  const [selectedRowIds, setSelectedRowIds] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<Bom | null>(null);

  const debouncedSearch = useDebounce(search);
  const statusFilter = filterValues.status?.[0] ?? "";
  const deleteBom = useDeleteBom();

  const { data, isLoading } = useBoms({
    page,
    limit,
    search: debouncedSearch.trim() || undefined,
    status: (statusFilter as BomStatus) || undefined,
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
      if (order !== "desc") params.set("order", order);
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
        { label: "Draft", value: "draft" },
        { label: "Inactive", value: "inactive" },
      ],
    },
  ];

  const handleReset = () => {
    setSearch("");
    setFilterValues({});
    setSortBy(DEFAULT_SORT);
    setOrder("desc");
    setPage(1);
    setLimit(DEFAULT_PAGE_SIZE);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    try {
      await deleteBom.mutateAsync(target.id);
      toast.success({
        title: "BOM Deleted",
        description: `"${target.bomNumber ?? target.id}" has been removed.`,
      });
      setDeleteTarget(null);
    } catch (error) {
      toast.error({
        title: "Could Not Delete BOM",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const columns: Column<Bom>[] = [
    {
      id: "bomnumber",
      header: "BOM Number",
      accessor: (row) => (
        <span className="whitespace-nowrap font-medium text-brand-700">{row.bomNumber ?? "—"}</span>
      ),
      sortable: true,
      isPrimary: true,
      minWidth: "140px",
    },
    {
      id: "product",
      header: "Product",
      accessor: (row) => (
        <span className="font-medium text-slate-900">{row.finishedGoodProductName}</span>
      ),
      minWidth: "200px",
    },
    {
      id: "producttype",
      header: "Product Type",
      accessor: (row) =>
        row.finishedGoodProductType ? (
          <span className="text-slate-600">{row.finishedGoodProductType}</span>
        ) : (
          <span className="text-slate-400">—</span>
        ),
      minWidth: "140px",
    },
    {
      id: "version",
      header: "Version",
      accessor: (row) => <span className="text-slate-600">{row.version}</span>,
      sortable: true,
      width: "90px",
    },
    {
      id: "components",
      header: "Components",
      accessor: (row) => <span className="text-slate-700">{row.componentCount}</span>,
      align: "right",
      width: "120px",
    },
    {
      id: "totalqty",
      header: "Total Qty",
      accessor: (row) => <span className="text-slate-700">{row.totalQuantity}</span>,
      align: "right",
      width: "110px",
    },
    {
      id: "status",
      header: "Status",
      accessor: (row) => <StatusBadge status={row.status} />,
      sortable: true,
      width: "110px",
    },
    {
      id: "createdat",
      header: "Created At",
      accessor: (row) => <DateTimeCell date={row.createdAt} showTime={false} />,
      sortable: true,
      hideOnMobile: true,
      width: "130px",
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
                id: "edit",
                label: "Edit",
                hidden: !can("bom.edit"),
                icon: <Pencil />,
                onClick: () => router.push(`/dashboard/manufacturing/bom/${row.id}/edit`),
              },
              {
                id: "delete",
                label: "Delete",
                hidden: !can("bom.delete"),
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
      title="No Matching BOMs"
      description="Try adjusting your search or filters."
      action={
        <Button variant="outline" onClick={handleReset}>
          Reset Filters
        </Button>
      }
    />
  ) : (
    <EmptyState
      title="No Bills of Materials Found"
      description="Create your first BOM to get started."
      action={
        <Can permission="bom.create">
          <Button
            onClick={() => router.push("/dashboard/manufacturing/bom/create")}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Create BOM
          </Button>
        </Can>
      }
    />
  );

  usePageHeader("Bill of Materials", "Manage BOMs for your finished goods.");
  useSeo("Bill of Materials", "Manage the Bill of Materials for your finished good products.");

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-end">
        <Can permission="bom.create">
          <Button
            onClick={() => router.push("/dashboard/manufacturing/bom/create")}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Create BOM
          </Button>
        </Can>
      </div>

      <PageToolbar
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search BOMs..."
        onOpenFilters={() => setFiltersOpen(true)}
        activeFilterCount={countActiveFilters(filterValues)}
        onReset={handleReset}
      />

      <FilterDrawer
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        title="Filter BOMs"
        description="Narrow down BOMs by status."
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

      <DataTable<Bom>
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
        title="Delete BOM"
        description={`Are you sure you want to delete BOM "${deleteTarget?.bomNumber ?? deleteTarget?.id}"? This action cannot be undone.`}
        variant="destructive"
        confirmLabel="Delete"
        loading={deleteBom.isPending}
        onConfirm={handleDelete}
      />
    </div>
  );
}

export default function BomListPage() {
  return (
    <Suspense fallback={null}>
      <BomListPageContent />
    </Suspense>
  );
}
