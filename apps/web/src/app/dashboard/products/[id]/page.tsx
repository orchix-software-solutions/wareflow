"use client";

import { Can } from "@/components/common/can";
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/status-badge";
import { DateTimeCell } from "@/components/common/date-time-cell";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import { ImagePreviewDialog } from "@/components/common/image-preview-dialog";
import { StockBadge } from "@/components/products/products";
import { useCurrencyFormat } from "@/hooks/general";
import { useProduct } from "@/hooks/products";
import { getStockStatus } from "@/lib/product-stock";

function DetailField({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
        {label}
      </dt>
      <dd className="mt-1 text-[14px] text-slate-900">{value}</dd>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="p-6">
      <h2 className="text-[15px] font-semibold text-slate-900">{title}</h2>
      <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">{children}</dl>
    </Card>
  );
}

const dash = (value: React.ReactNode) => value || "—";
const dim = (value: number | null, unit: string) => (value === null ? "—" : `${value} ${unit}`);

export default function ViewProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: product, isLoading } = useProduct(id);
  const currency = useCurrencyFormat();
  const [previewOpen, setPreviewOpen] = useState(false);

  usePageHeader(product?.name ?? "Product", "Product details.");
  useSeo(product?.name ?? "Product", "View details for this product.");

  if (isLoading) return <FullPageSpinner />;
  if (!product) return <p className="text-[14px] text-slate-500">Product not found.</p>;

  const hasDimensions =
    product.weight !== null ||
    product.length !== null ||
    product.width !== null ||
    product.height !== null;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          leftIcon={<ArrowLeft className="h-4 w-4" />}
          onClick={() => router.push("/dashboard/products")}
        >
          Back
        </Button>
        <Can permission="products.edit">
          <Button
            leftIcon={<Pencil className="h-4 w-4" />}
            onClick={() => router.push(`/dashboard/products/${id}/edit`)}
          >
            Edit Product
          </Button>
        </Can>
      </div>

      <Card className="p-6">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            aria-label="Preview product image"
            className="cursor-zoom-in rounded-lg transition-opacity hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            <Avatar
              name={product.name}
              src={product.imageUrl ?? undefined}
              size="lg"
              className="rounded-lg"
            />
          </button>
          <div className="min-w-0">
            <h2 className="truncate text-[17px] font-semibold text-slate-900">{product.name}</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">
              {product.code ? `${product.code} · ` : ""}SKU: {product.sku}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusBadge status={product.status} />
              <StockBadge status={getStockStatus(product)} />
            </div>
          </div>
        </div>
      </Card>

      <Section title="General Information">
        <DetailField label="Product Code" value={dash(product.code)} />
        <DetailField label="Product Name" value={product.name} />
        <DetailField label="SKU" value={product.sku} />
        <DetailField label="Barcode" value={dash(product.barcode)} />
        <DetailField label="Unit" value={product.unitName} />
        <DetailField label="Status" value={<StatusBadge status={product.status} />} />
        <div className="sm:col-span-2">
          <DetailField label="Description" value={dash(product.description)} />
        </div>
      </Section>

      <Section title="Inventory">
        <DetailField label="Track Inventory" value={product.trackInventory ? "Yes" : "No"} />
        <DetailField label="Warehouse" value={dash(product.warehouseName)} />
        <DetailField label="Available Stock" value={product.availableStock} />
        <DetailField label="Opening Stock" value={product.openingStock} />
        <DetailField label="Reorder Level" value={product.reorderLevel} />
        <DetailField label="Minimum Stock" value={product.minStock} />
        <DetailField label="Maximum Stock" value={product.maxStock} />
      </Section>

      <Section title="Pricing">
        <DetailField label="Cost Price" value={currency.format(product.costPrice)} />
        <DetailField label="Selling Price" value={currency.format(product.sellingPrice)} />
        <DetailField label="MRP" value={currency.format(product.mrp)} />
        <DetailField label="Tax Included" value={product.taxIncluded ? "Yes" : "No"} />
      </Section>

      <Section title="Supplier">
        <DetailField label="Default Supplier" value={dash(product.defaultSupplierName)} />
        <DetailField label="Supplier SKU" value={dash(product.supplierSku)} />
        <DetailField label="Purchase Price" value={currency.format(product.purchasePrice)} />
      </Section>

      {hasDimensions && (
        <Section title="Dimensions">
          <DetailField label="Weight" value={dim(product.weight, "kg")} />
          <DetailField label="Length" value={dim(product.length, "cm")} />
          <DetailField label="Width" value={dim(product.width, "cm")} />
          <DetailField label="Height" value={dim(product.height, "cm")} />
        </Section>
      )}

      <Section title="Record">
        <DetailField label="Created At" value={<DateTimeCell date={product.createdAt} />} />
        <DetailField label="Updated At" value={<DateTimeCell date={product.updatedAt} />} />
      </Section>

      <ImagePreviewDialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        src={product.imageUrl}
        alt={product.name}
        title={product.name}
      />
    </div>
  );
}
