"use client";

import { Can } from "@/components/common/can";
import { useCan } from "@/hooks/use-can";
import { Suspense, useMemo, useRef, useEffect, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Eye, Pencil, Trash2, Star, Settings2 } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useDebounce } from "@/hooks/use-debounce";
import { useUnits, useDeleteUnit, unitsKeys } from "@/hooks/units";
import { useUnitCategories } from "@/hooks/unit-categories";
import { PageToolbar } from "@/components/common/page-toolbar";
import { DataTable } from "@/components/common/data-table";
import type { Column } from "@/components/common/data-table";
import { EmptyState } from "@/components/common/empty-state";
import { ActionMenu } from "@/components/common/action-menu";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { FilterDrawer, countActiveFilters } from "@/components/common/filter-drawer";
import { DateTimeCell } from "@/components/common/date-time-cell";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";
import { apiClient, type ApiError } from "@/services/api-client";
import type { Unit, UnitStatus } from "@/types/unit";

const DEFAULT_PAGE_SIZE = 50;
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const SORT_FIELDS = ["name", "shortcode", "status", "createdat", "updatedat"] as const;
type SortField = (typeof SORT_FIELDS)[number];
const DEFAULT_SORT: SortField = "name";

function conversionSummary(unit: Unit): string | null {
  if (!unit.supportsConversion) return null;
  if (unit.isBaseUnit) return "Base unit";
  if (!unit.baseUnitName) return null;
  return `1 ${unit.shortCode} = ${unit.conversionFactor} ${unit.baseUnitShortCode ?? unit.baseUnitName}`;
}

function exportToCsv(rows: Unit[]) {
  const header = [
    "Unit Name",
    "Short Code",
    "Category",
    "Base Unit",
    "Conversion",
    "Description",
    "Status",
    "Created At",
    "Updated At",
  ];
  const body = rows.map((u) => [
    u.name,
    u.shortCode,
    u.categoryName ?? "",
    u.isBaseUnit ? "Yes" : "No",
    conversionSummary(u) ?? "",
    u.description ?? "",
    u.status,
    u.createdAt,
    u.updatedAt,
  ]);
  const csv = [header, ...body]
    .map((row) => row.map((v) => `"${v.replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "units.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function parsePositiveInt(value: string | null, fallback: number): number {
  const n = Number(value);
  return value && Number.isFinite(n) && n > 0 ? Math.trunc(n) : fallback;
}

function UnitsPageContent() {
  const { can } = useCan();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const [filterValues, setFilterValues] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
    const status = searchParams.get("status");
    if (status) initial.status = [status];
    const categoryId = searchParams.get("categoryId");
    if (categoryId) initial.categoryId = [categoryId];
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
  const [deleteTarget, setDeleteTarget] = useState<Unit | null>(null);

  const debouncedSearch = useDebounce(search);
  const statusFilter = filterValues.status?.[0] ?? "";
  const categoryFilter = filterValues.categoryId?.[0] ?? "";

  const deleteUnit = useDeleteUnit();

  const { data: categoriesData } = useUnitCategories({
    page: 1,
    limit: 100,
    status: "active",
    sortby: "name",
    order: "asc",
  });
  const categoryOptions = useMemo(
    () => (categoriesData?.data ?? []).map((c) => ({ label: c.name, value: c.id })),
    [categoriesData],
  );

  const setDefaultMutation = useMutation<Unit, ApiError, string>({
    mutationFn: (id) => apiClient.patch<Unit>(`/products/units/${id}`, { isDefault: true }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: unitsKeys.all });
      toast.success({
        title: "Default Unit Updated",
        description: `"${data.name}" is now the default unit.`,
      });
    },
    onError: (error) => {
      toast.error({
        title: "Could Not Set Default Unit",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    },
  });

  const { data, isLoading } = useUnits({
    page,
    limit,
    search: debouncedSearch.trim() || undefined,
    status: (statusFilter as UnitStatus) || undefined,
    categoryId: categoryFilter || undefined,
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
      if (categoryFilter) params.set("categoryId", categoryFilter);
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
  }, [search, statusFilter, categoryFilter, page, limit, sortBy, order, pathname, router]);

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
    {
      id: "categoryId",
      label: "Category",
      type: "single" as const,
      options: categoryOptions,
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
      await deleteUnit.mutateAsync(target.id);
      toast.success({
        title: "Unit Deleted",
        description: `"${target.name}" has been removed.`,
      });
      setDeleteTarget(null);
    } catch (error) {
      toast.error({
        title: "Could Not Delete Unit",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const columns: Column<Unit>[] = [
    {
      id: "name",
      header: "Unit Name",
      accessor: (row) => (
        <div className="flex items-center gap-2">
          <span className="font-medium text-slate-900">{row.name}</span>
          {row.isDefault && <Badge variant="success">Default</Badge>}
        </div>
      ),
      sortable: true,
      isPrimary: true,
      minWidth: "200px",
    },
    {
      id: "code",
      header: "ID",
      accessor: (row) =>
        row.code ? (
          <span className="whitespace-nowrap font-medium text-brand-700">{row.code}</span>
        ) : (
          <span className="text-slate-400">—</span>
        ),
      minWidth: "160px",
      width: "200px",
    },
    {
      id: "shortcode",
      header: "Short Code",
      accessor: (row) => (
        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[12px] font-medium text-slate-700">
          {row.shortCode}
        </span>
      ),
      sortable: true,
      width: "110px",
    },
    {
      id: "category",
      header: "Category",
      accessor: (row) =>
        row.categoryName ? (
          <span className="text-slate-700">{row.categoryName}</span>
        ) : (
          <span className="text-slate-400">—</span>
        ),
      width: "130px",
    },
    {
      id: "isbaseunit",
      header: "Base Unit",
      accessor: (row) => (
        <Badge variant={row.isBaseUnit ? "success" : "default"}>
          {row.isBaseUnit ? "Yes" : "No"}
        </Badge>
      ),
      width: "100px",
    },
    {
      id: "conversion",
      header: "Conversion",
      accessor: (row) => {
        const summary = conversionSummary(row);
        return summary ? (
          <span className="whitespace-nowrap text-slate-600">{summary}</span>
        ) : (
          <span className="text-slate-400">—</span>
        );
      },
      minWidth: "160px",
      hideOnMobile: true,
    },
    {
      id: "description",
      header: "Description",
      accessor: (row) =>
        row.description ? (
          <span className="text-slate-600">{row.description}</span>
        ) : (
          <span className="text-slate-400">—</span>
        ),
      minWidth: "200px",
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
                id: "view",
                label: "View",
                icon: <Eye />,
                onClick: () => router.push(`/dashboard/products/units/${row.id}`),
              },
              {
                id: "edit",
                label: "Edit",
                hidden: !can("products.edit"),
                icon: <Pencil />,
                onClick: () => router.push(`/dashboard/products/units/${row.id}/edit`),
              },
              ...(!row.isDefault
                ? [
                    {
                      id: "set-default",
                      label: "Set as Default",
                      icon: <Star />,
                      onClick: () => setDefaultMutation.mutate(row.id),
                    },
                  ]
                : []),
              {
                id: "delete",
                label: "Delete",
                hidden: !can("products.delete"),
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

  const hasActiveQuery = Boolean(debouncedSearch.trim() || statusFilter || categoryFilter);
  const emptyState = hasActiveQuery ? (
    <EmptyState
      title="No Matching Units"
      description="Try adjusting your search or filters."
      action={
        <Button variant="outline" onClick={handleReset}>
          Reset Filters
        </Button>
      }
    />
  ) : (
    <EmptyState
      title="No Units Found"
      description="Create your first unit of measurement to get started."
      action={
        <Can permission="products.create">
          <Button
            onClick={() => router.push("/dashboard/products/units/create")}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Add Unit
          </Button>
        </Can>
      }
    />
  );

  usePageHeader("Units", "Manage units of measurement for your products.");
  useSeo("Units", "Manage the units of measurement used across your products and inventory.");

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-end gap-3">
        <Button
          variant="outline"
          onClick={() => router.push("/dashboard/products/unit-categories")}
          leftIcon={<Settings2 className="h-4 w-4" />}
        >
          Manage Categories
        </Button>
        <Can permission="products.create">
          <Button
            onClick={() => router.push("/dashboard/products/units/create")}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Add Unit
          </Button>
        </Can>
      </div>

      <PageToolbar
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search units..."
        onOpenFilters={() => setFiltersOpen(true)}
        activeFilterCount={countActiveFilters(filterValues)}
        onReset={handleReset}
        onExport={() => exportToCsv(rows)}
      />

      <FilterDrawer
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        title="Filter Units"
        description="Narrow down units by status."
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

      <DataTable<Unit>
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
        title="Delete Unit"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        warning="Products using this unit will need to be reassigned."
        variant="destructive"
        confirmLabel="Delete"
        loading={deleteUnit.isPending}
        onConfirm={handleDelete}
      />
    </div>
  );
}

export default function UnitsPage() {
  return (
    <Suspense fallback={null}>
      <UnitsPageContent />
    </Suspense>
  );
}
