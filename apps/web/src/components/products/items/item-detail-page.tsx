"use client";

import { Can } from "@/components/common/can";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Pencil, FileText } from "lucide-react";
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
import type { ItemCategory } from "@/types/product";
import { ITEM_CATEGORY_CONFIG, ITEM_MODULES } from "./item-config";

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

export function ItemDetailPage({ itemCategory, id }: { itemCategory: ItemCategory; id: string }) {
  const router = useRouter();
  const { data: product, isLoading } = useProduct(id);
  const currency = useCurrencyFormat();
  const [previewOpen, setPreviewOpen] = useState(false);

  const mod = ITEM_MODULES[itemCategory];
  const cfg = ITEM_CATEGORY_CONFIG[itemCategory];
  const basePath = `/dashboard/${mod.slug}`;

  usePageHeader(product?.name ?? mod.singular, `${mod.singular} details.`, undefined, [
    { label: mod.plural, href: basePath },
    { label: product?.name ?? "Details" },
  ]);
  useSeo(product?.name ?? mod.singular, `View details for this ${mod.singular.toLowerCase()}.`);

  if (isLoading) return <FullPageSpinner />;
  if (!product) return <p className="text-[14px] text-slate-500">{mod.singular} not found.</p>;

  const specEntries = Object.entries(product.specificationsData ?? {}).filter(([, v]) => v);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          leftIcon={<ArrowLeft className="h-4 w-4" />}
          onClick={() => router.push(basePath)}
        >
          Back
        </Button>
        <Can permission="products.edit">
          <Button
            leftIcon={<Pencil className="h-4 w-4" />}
            onClick={() => router.push(`${basePath}/${id}/edit`)}
          >
            Edit {mod.singular}
          </Button>
        </Can>
      </div>

      <Card className="p-6">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            aria-label="Preview image"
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
        <DetailField label="ID" value={dash(product.code)} />
        <DetailField label="Name" value={product.name} />
        <DetailField label="SKU" value={product.sku} />
        <DetailField label="Barcode" value={dash(product.barcode)} />
        <div className="sm:col-span-2">
          <DetailField label="Description" value={dash(product.description)} />
        </div>
      </Section>

      {specEntries.length > 0 && (
        <Section title="Specifications">
          {specEntries.map(([k, v]) => (
            <DetailField key={k} label={k} value={v} />
          ))}
        </Section>
      )}

      <Section title="Units & Inventory">
        <DetailField label="Inventory Unit" value={product.unitName} />
        {cfg.units.purchase && (
          <>
            <DetailField label="Purchase Unit" value={dash(product.purchaseUnitName)} />
            <DetailField label="Purchase Conversion" value={product.purchaseConversionFactor} />
          </>
        )}
        {cfg.units.sales && (
          <>
            <DetailField label="Sales Unit" value={dash(product.salesUnitName)} />
            <DetailField label="Sales Conversion" value={product.salesConversionFactor} />
          </>
        )}
        <DetailField label="Track Inventory" value={product.trackInventory ? "Yes" : "No"} />
        {product.trackInventory && (
          <>
            <DetailField label="Warehouse" value={dash(product.warehouseName)} />
            <DetailField label="Available Stock" value={product.availableStock} />
            <DetailField label="Opening Stock" value={product.openingStock} />
            <DetailField label="Reorder Level" value={product.reorderLevel} />
            <DetailField label="Minimum Stock" value={product.minStock} />
            <DetailField label="Maximum Stock" value={product.maxStock} />
          </>
        )}
      </Section>

      <Section title="Pricing">
        {cfg.pricing.standardCost && (
          <DetailField label="Standard Cost" value={currency.format(product.standardCost)} />
        )}
        {cfg.pricing.purchaseCost && (
          <DetailField label="Purchase Cost" value={currency.format(product.costPrice)} />
        )}
        {cfg.pricing.sellingPrice && (
          <DetailField label="Selling Price" value={currency.format(product.sellingPrice)} />
        )}
        {cfg.showTax && (
          <>
            <DetailField label="Tax Category" value={dash(product.taxCategory)} />
            <DetailField label="HSN Code" value={dash(product.hsnCode)} />
            <DetailField label="GST %" value={product.gstPercentage} />
          </>
        )}
      </Section>

      {product.attachments.length > 0 && (
        <Section title={`Attachments (${product.attachments.length})`}>
          <div className="sm:col-span-2 flex flex-col gap-1.5">
            {product.attachments.map((a) => (
              <a
                key={a.id}
                href={a.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 text-[13px] text-brand-600 hover:underline"
              >
                <FileText className="h-3.5 w-3.5 shrink-0" />
                {a.fileName}
              </a>
            ))}
          </div>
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
