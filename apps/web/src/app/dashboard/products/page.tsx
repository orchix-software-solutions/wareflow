"use client";

import { Can } from "@/components/common/can";
import { useCan } from "@/hooks/use-can";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Plus, Eye, Pencil, Trash2, Printer } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useDebounce } from "@/hooks/use-debounce";
import { useProducts, useDeleteProduct } from "@/hooks/products";
import { useCurrencyFormat } from "@/hooks/general";
import { PageToolbar } from "@/components/common/page-toolbar";
import { DataTable } from "@/components/common/data-table";
import type { Column } from "@/components/common/data-table";
import { EmptyState } from "@/components/common/empty-state";
import { ActionMenu } from "@/components/common/action-menu";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { FilterDrawer, countActiveFilters } from "@/components/common/filter-drawer";
import type { FilterGroup } from "@/components/common/filter-drawer";
import { DateTimeCell } from "@/components/common/date-time-cell";
import { ImagePreviewDialog } from "@/components/common/image-preview-dialog";
import { StatusBadge } from "@/components/ui/status-badge";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { StockBadge } from "@/components/products/products";
import { toast } from "@/lib/toast";
import { getStockStatus } from "@/lib/product-stock";
import type { Product, ProductStatus } from "@/types/product";

const DEFAULT_PAGE_SIZE = 50;
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const SORT_FIELDS = ["name", "sku", "status", "updatedat"] as const;
type SortField = (typeof SORT_FIELDS)[number];
const DEFAULT_SORT: SortField = "name";

function exportToCsv(rows: Product[]) {
  const header = [
    "Product Code",
    "Product Name",
    "SKU",
    "Barcode",
    "Unit",
    "Available Stock",
    "Selling Price",
    "Status",
    "Updated At",
  ];
  const body = rows.map((p) => [
    p.code ?? "",
    p.name,
    p.sku,
    p.barcode ?? "",
    p.unitName,
    String(p.availableStock),
    String(p.sellingPrice),
    p.status,
    p.updatedAt,
  ]);
  const csv = [header, ...body]
    .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "products.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function parsePositiveInt(value: string | null, fallback: number): number {
  const n = Number(value);
  return value && Number.isFinite(n) && n > 0 ? Math.trunc(n) : fallback;
}

function ProductsPageContent() {
  const { can } = useCan();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currency = useCurrencyFormat();

  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const [filterValues, setFilterValues] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
    for (const key of ["status"]) {
      const value = searchParams.get(key);
      if (value) initial[key] = [value];
    }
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
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [previewProduct, setPreviewProduct] = useState<Product | null>(null);

  const debouncedSearch = useDebounce(search);
  const statusFilter = filterValues.status?.[0] ?? "";

  const deleteProduct = useDeleteProduct();

  const { data, isLoading } = useProducts({
    page,
    limit,
    search: debouncedSearch.trim() || undefined,
    status: (statusFilter as ProductStatus) || undefined,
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

  const filterGroups: FilterGroup[] = useMemo(
    () => [
      {
        id: "status",
        label: "Status",
        type: "single",
        options: [
          { label: "Active", value: "active" },
          { label: "Inactive", value: "inactive" },
        ],
      },
    ],
    [],
  );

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
      await deleteProduct.mutateAsync(target.id);
      toast.success({
        title: "Product Deleted",
        description: `"${target.name}" has been removed.`,
      });
      setDeleteTarget(null);
    } catch (error) {
      toast.error({
        title: "Could Not Delete Product",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const handlePrintLabel = (product: Product) => {
    toast.info({
      title: "Printing Barcode Label",
      description: `Preparing a barcode label for "${product.name}".`,
    });
  };

  const columns: Column<Product>[] = [
    {
      id: "image",
      header: "",
      accessor: (row) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setPreviewProduct(row);
          }}
          aria-label={`Preview image for ${row.name}`}
          className="cursor-zoom-in rounded-lg transition-opacity hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          <Avatar
            name={row.name}
            src={row.imageUrl ?? undefined}
            size="sm"
            className="rounded-lg"
          />
        </button>
      ),
      width: "56px",
    },
    {
      id: "name",
      header: "Product Name",
      accessor: (row) => <span className="font-medium text-slate-900">{row.name}</span>,
      sortable: true,
      isPrimary: true,
      minWidth: "200px",
    },
    {
      id: "sku",
      header: "SKU",
      accessor: (row) => (
        <span className="inline-block whitespace-nowrap rounded-md bg-slate-100 px-2 py-0.5 text-[12px] font-medium text-slate-700">
          {row.sku}
        </span>
      ),
      sortable: true,
      minWidth: "200px",
    },
    {
      id: "unit",
      header: "Unit",
      accessor: (row) => <span className="text-[13px] text-slate-600">{row.unitName}</span>,
      hideOnMobile: true,
      width: "110px",
    },
    {
      id: "availableStock",
      header: "Available Stock",
      accessor: (row) => (
        <div className="flex items-center gap-2">
          <span className="font-medium text-slate-900">{row.availableStock}</span>
          <StockBadge status={getStockStatus(row)} />
        </div>
      ),
      align: "right",
      minWidth: "170px",
    },
    {
      id: "sellingPrice",
      header: "Selling Price",
      accessor: (row) => (
        <span className="font-medium text-slate-900">{currency.format(row.sellingPrice)}</span>
      ),
      align: "right",
      width: "130px",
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
                onClick: () => router.push(`/dashboard/products/${row.id}`),
              },
              {
                id: "edit",
                label: "Edit",
                hidden: !can("products.edit"),
                icon: <Pencil />,
                onClick: () => router.push(`/dashboard/products/${row.id}/edit`),
              },
              {
                id: "print",
                label: "Print Barcode Label",
                icon: <Printer />,
                onClick: () => handlePrintLabel(row),
              },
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

  const hasActiveQuery = Boolean(debouncedSearch.trim() || statusFilter);
  const emptyState = hasActiveQuery ? (
    <EmptyState
      title="No Matching Products"
      description="Try adjusting your search or filters."
      action={
        <Button variant="outline" onClick={handleReset}>
          Reset Filters
        </Button>
      }
    />
  ) : (
    <EmptyState
      title="No Products Found"
      description="Add your first product to get started."
      action={
        <Can permission="products.create">
          <Button
            onClick={() => router.push("/dashboard/products/create")}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Add Product
          </Button>
        </Can>
      }
    />
  );

  usePageHeader("Products", "Manage your product catalogue.");
  useSeo("Products", "Browse and manage your product catalogue.");

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-end">
        <Can permission="products.create">
          <Button
            onClick={() => router.push("/dashboard/products/create")}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Add Product
          </Button>
        </Can>
      </div>

      <PageToolbar
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search by name, SKU, or barcode..."
        onOpenFilters={() => setFiltersOpen(true)}
        activeFilterCount={countActiveFilters(filterValues)}
        onReset={handleReset}
        onExport={() => exportToCsv(rows)}
      />

      <FilterDrawer
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        title="Filter Products"
        description="Narrow down products by status."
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

      <DataTable<Product>
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        isLoading={isLoading}
        emptyState={emptyState}
        density="compact"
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
        title="Delete Product"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        warning="Stock, pricing, and history for this product will be removed."
        variant="destructive"
        confirmLabel="Delete"
        loading={deleteProduct.isPending}
        onConfirm={handleDelete}
      />

      <ImagePreviewDialog
        open={!!previewProduct}
        onOpenChange={(open) => !open && setPreviewProduct(null)}
        src={previewProduct?.imageUrl}
        alt={previewProduct?.name ?? "Product image"}
        title={previewProduct?.name}
      />
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={null}>
      <ProductsPageContent />
    </Suspense>
  );
}
