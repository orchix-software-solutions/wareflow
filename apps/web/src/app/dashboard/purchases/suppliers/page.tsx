"use client";

import { Can } from "@/components/common/can";
import { useCan } from "@/hooks/use-can";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Plus, Eye, Pencil, Trash2 } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useDebounce } from "@/hooks/use-debounce";
import { useSuppliers, useDeleteSupplier } from "@/hooks/suppliers";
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
import type { Supplier, SupplierStatus } from "@/types/supplier";

const PAYMENT_TERMS = [
  { label: "Due on Receipt", value: "due_on_receipt" },
  { label: "Net 15", value: "net_15" },
  { label: "Net 30", value: "net_30" },
  { label: "Net 45", value: "net_45" },
  { label: "Net 60", value: "net_60" },
];

const PAYMENT_TERMS_MAP: Record<string, string> = Object.fromEntries(
  PAYMENT_TERMS.map(({ value, label }) => [value, label]),
);

const DEFAULT_PAGE_SIZE = 50;
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const SORT_FIELDS = ["name", "status", "updatedat"] as const;
type SortField = (typeof SORT_FIELDS)[number];
const DEFAULT_SORT: SortField = "updatedat";

function exportToCsv(rows: Supplier[]) {
  const header = [
    "Supplier Code",
    "Supplier Name",
    "Contact Person",
    "Phone",
    "Email",
    "Payment Terms",
    "Status",
    "Updated At",
  ];
  const body = rows.map((s) => [
    s.code ?? "",
    s.name,
    s.contactPerson ?? "",
    s.phone ?? "",
    s.email ?? "",
    PAYMENT_TERMS_MAP[s.paymentTerms] ?? s.paymentTerms,
    s.status,
    s.updatedAt,
  ]);
  const csv = [header, ...body]
    .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "suppliers.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function parsePositiveInt(value: string | null, fallback: number): number {
  const n = Number(value);
  return value && Number.isFinite(n) && n > 0 ? Math.trunc(n) : fallback;
}

function SuppliersPageContent() {
  const { can } = useCan();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const [filterValues, setFilterValues] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
    const status = searchParams.get("status");
    if (status) initial.status = [status];
    const pt = searchParams.get("paymentterms");
    if (pt) initial.paymentTerms = [pt];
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
  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);

  const debouncedSearch = useDebounce(search);
  const statusFilter = filterValues.status?.[0] ?? "";
  const paymentTermsFilter = filterValues.paymentTerms?.[0] ?? "";

  const deleteSupplier = useDeleteSupplier();

  const { data, isLoading } = useSuppliers({
    page,
    limit,
    search: debouncedSearch.trim() || undefined,
    status: (statusFilter as SupplierStatus) || undefined,
    paymentTerms: paymentTermsFilter || undefined,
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
      if (paymentTermsFilter) params.set("paymentterms", paymentTermsFilter);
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
  }, [search, statusFilter, paymentTermsFilter, page, limit, sortBy, order, pathname, router]);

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
      id: "paymentTerms",
      label: "Payment Terms",
      type: "single" as const,
      options: PAYMENT_TERMS,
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
      await deleteSupplier.mutateAsync(target.id);
      toast.success({
        title: "Supplier Deleted",
        description: `"${target.name}" has been removed.`,
      });
      setDeleteTarget(null);
    } catch (error) {
      toast.error({
        title: "Could Not Delete Supplier",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const columns: Column<Supplier>[] = [
    {
      id: "code",
      header: "ID",
      accessor: (row) =>
        row.code ? (
          <span className="font-medium text-brand-700">{row.code}</span>
        ) : (
          <span className="text-slate-400">—</span>
        ),
      minWidth: "160px",
      width: "200px",
    },
    {
      id: "name",
      header: "Supplier Name",
      accessor: (row) => <span className="font-medium text-slate-900">{row.name}</span>,
      sortable: true,
      isPrimary: true,
      minWidth: "180px",
    },
    {
      id: "contactPerson",
      header: "Contact Person",
      accessor: (row) =>
        row.contactPerson ? (
          <span className="text-slate-700">{row.contactPerson}</span>
        ) : (
          <span className="text-slate-400">—</span>
        ),
      minWidth: "150px",
    },
    {
      id: "phone",
      header: "Phone",
      accessor: (row) =>
        row.phone ? (
          <a
            href={`tel:${row.phone}`}
            onClick={(e) => e.stopPropagation()}
            className="text-brand-600 hover:underline"
          >
            {row.phone}
          </a>
        ) : (
          <span className="text-slate-400">—</span>
        ),
      minWidth: "160px",
      width: "190px",
    },
    {
      id: "email",
      header: "Email",
      accessor: (row) =>
        row.email ? (
          <a
            href={`mailto:${row.email}`}
            onClick={(e) => e.stopPropagation()}
            className="text-brand-600 hover:underline"
          >
            {row.email}
          </a>
        ) : (
          <span className="text-slate-400">—</span>
        ),
      minWidth: "180px",
    },
    {
      id: "paymentTerms",
      header: "Payment Terms",
      accessor: (row) => (
        <span className="text-slate-700">
          {PAYMENT_TERMS_MAP[row.paymentTerms] ?? row.paymentTerms}
        </span>
      ),
      width: "140px",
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
                onClick: () => router.push(`/dashboard/purchases/suppliers/${row.id}`),
              },
              {
                id: "edit",
                label: "Edit",
                hidden: !can("suppliers.edit"),
                icon: <Pencil />,
                onClick: () => router.push(`/dashboard/purchases/suppliers/${row.id}/edit`),
              },
              {
                id: "delete",
                label: "Delete",
                hidden: !can("suppliers.delete"),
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

  const hasActiveQuery = Boolean(debouncedSearch.trim() || statusFilter || paymentTermsFilter);
  const emptyState = hasActiveQuery ? (
    <EmptyState
      title="No Matching Suppliers"
      description="Try adjusting your search or filters."
      action={
        <Button variant="outline" onClick={handleReset}>
          Reset Filters
        </Button>
      }
    />
  ) : (
    <EmptyState
      title="No Suppliers Found"
      description="Add your first supplier to start managing procurement contacts."
      action={
        <Can permission="suppliers.create">
          <Button
            onClick={() => router.push("/dashboard/purchases/suppliers/create")}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Add Supplier
          </Button>
        </Can>
      }
    />
  );

  usePageHeader("Suppliers", "Manage your supplier relationships and procurement contacts.");
  useSeo("Suppliers", "Manage your supplier relationships and procurement contacts.");

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-end">
        <Can permission="suppliers.create">
          <Button
            onClick={() => router.push("/dashboard/purchases/suppliers/create")}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Add Supplier
          </Button>
        </Can>
      </div>

      <PageToolbar
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search suppliers..."
        onOpenFilters={() => setFiltersOpen(true)}
        activeFilterCount={countActiveFilters(filterValues)}
        onReset={handleReset}
        onExport={() => exportToCsv(rows)}
      />

      <FilterDrawer
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        title="Filter Suppliers"
        description="Narrow down suppliers by status or payment terms."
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

      <DataTable<Supplier>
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
        title="Delete Supplier"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        warning="All associated purchase history will be affected."
        variant="destructive"
        confirmLabel="Delete"
        loading={deleteSupplier.isPending}
        onConfirm={handleDelete}
      />
    </div>
  );
}

export default function SuppliersPage() {
  return (
    <Suspense fallback={null}>
      <SuppliersPageContent />
    </Suspense>
  );
}
