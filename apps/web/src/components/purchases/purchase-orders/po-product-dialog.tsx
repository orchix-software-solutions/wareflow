"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil } from "lucide-react";
import { ResponsiveDialog } from "@/components/common/responsive-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { useCurrencyFormat } from "@/hooks/general";
import { useProducts } from "@/hooks/products";

export interface PoProductDraft {
  productId: string;
  productName: string;
  description: string;
  unit: string;
  quantityOrdered: string;
  unitCost: string;
  discountAmount: string;
  taxRate: string;
}

interface PurchaseOrderProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pass a draft to edit that line; omit/null to add a new one. */
  initial: PoProductDraft | null;
  onSubmit: (draft: PoProductDraft) => void;
}

const EMPTY_DRAFT: PoProductDraft = {
  productId: "",
  productName: "",
  description: "",
  unit: "",
  quantityOrdered: "1",
  unitCost: "0",
  discountAmount: "0",
  taxRate: "0",
};

/** Add/edit a single Purchase Order line item. */
export function PurchaseOrderProductDialog({
  open,
  onOpenChange,
  initial,
  onSubmit,
}: PurchaseOrderProductDialogProps) {
  const currency = useCurrencyFormat();
  const [draft, setDraft] = useState<PoProductDraft>(EMPTY_DRAFT);
  const [error, setError] = useState("");

  const { data: productsPage } = useProducts({
    itemCategory: "raw_material,consumable",
    limit: 100,
    status: "active",
    sortby: "name",
    order: "asc",
  });
  const products = productsPage?.data ?? [];
  const productOptions = products.map((p) => ({ label: p.name, value: p.id }));

  const selectedProduct = products.find((p) => p.id === draft.productId);
  const showStockHint =
    selectedProduct != null &&
    selectedProduct.purchaseConversionFactor !== 1 &&
    selectedProduct.purchaseUnitName != null &&
    selectedProduct.purchaseUnitName !== selectedProduct.unitName;
  const estStockQty = selectedProduct
    ? Number(draft.quantityOrdered) * selectedProduct.purchaseConversionFactor
    : 0;

  useEffect(() => {
    if (open) {
      setDraft(initial ?? EMPTY_DRAFT);
      setError("");
    }
  }, [open, initial]);

  function onProductChange(productId: string) {
    const product = products.find((p) => p.id === productId);
    setDraft((prev) => ({
      ...prev,
      productId,
      productName: product?.name ?? "",
      description: product?.description ?? "",
      unit: product?.purchaseUnitName ?? product?.unitName ?? "",
      unitCost: product ? String(product.purchasePrice) : prev.unitCost,
      taxRate: product ? String(product.taxRate) : prev.taxRate,
    }));
    setError("");
  }

  function handleSubmit() {
    if (!draft.productId) {
      setError("Select a product to continue.");
      return;
    }
    onSubmit(draft);
    onOpenChange(false);
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={initial ? "Edit Product" : "Add Product"}
      description="Set the product, quantity, and pricing for this line item."
      footer={
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            leftIcon={initial ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            onClick={handleSubmit}
          >
            {initial ? "Save Changes" : "Add to Order"}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <SearchableSelect
          label="Product"
          required
          options={productOptions}
          value={draft.productId}
          onValueChange={onProductChange}
          placeholder="Select product"
          searchPlaceholder="Search products..."
          error={error}
        />
        <Input
          label="Description"
          placeholder="Auto-filled"
          value={draft.description}
          onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
        />
        <div className="grid grid-cols-2 gap-4">
          <Input label="Unit" value={draft.unit} placeholder="—" disabled />
          <Input
            label="Ordered Qty"
            type="number"
            min={1}
            value={draft.quantityOrdered}
            onChange={(e) => setDraft((prev) => ({ ...prev, quantityOrdered: e.target.value }))}
          />
        </div>
        {showStockHint && (
          <p className="-mt-2 text-[13px] text-slate-500">
            ≈ {estStockQty} {selectedProduct!.unitName} (est. stock qty)
          </p>
        )}
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Unit Cost"
            type="number"
            step={currency.step}
            leftIcon={currency.position === "before" ? currency.symbol : undefined}
            rightIcon={currency.position === "after" ? currency.symbol : undefined}
            value={draft.unitCost}
            onChange={(e) => setDraft((prev) => ({ ...prev, unitCost: e.target.value }))}
          />
          <Input
            label="Discount"
            type="number"
            step={currency.step}
            value={draft.discountAmount}
            onChange={(e) => setDraft((prev) => ({ ...prev, discountAmount: e.target.value }))}
          />
        </div>
        <Input
          label="Tax Rate (%)"
          type="number"
          min={0}
          max={100}
          step="0.01"
          value={draft.taxRate}
          onChange={(e) => setDraft((prev) => ({ ...prev, taxRate: e.target.value }))}
        />
      </div>
    </ResponsiveDialog>
  );
}
