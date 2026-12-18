"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { ResponsiveDialog } from "@/components/common/responsive-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { useCurrencyFormat } from "@/hooks/general";
import { useProducts } from "@/hooks/products";

export interface PrManualItemDraft {
  productId: string;
  productName: string;
  unit: string;
  unitCost: string;
  returnQuantity: string;
}

interface PrManualItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (draft: PrManualItemDraft) => void;
}

const EMPTY_DRAFT: PrManualItemDraft = {
  productId: "",
  productName: "",
  unit: "",
  unitCost: "0",
  returnQuantity: "1",
};

/**
 * Adds a manually-sourced purchase return line item (no purchase order or
 * goods receipt link, so no returnable-quantity check applies server-side).
 */
export function PrManualItemDialog({ open, onOpenChange, onSubmit }: PrManualItemDialogProps) {
  const currency = useCurrencyFormat();
  const [draft, setDraft] = useState<PrManualItemDraft>(EMPTY_DRAFT);
  const [error, setError] = useState("");

  const { data: productsPage } = useProducts({
    limit: 100,
    status: "active",
    sortby: "name",
    order: "asc",
  });
  const products = productsPage?.data ?? [];
  const productOptions = products.map((p) => ({ label: p.name, value: p.id }));

  useEffect(() => {
    if (open) {
      setDraft(EMPTY_DRAFT);
      setError("");
    }
  }, [open]);

  function onProductChange(productId: string) {
    const product = products.find((p) => p.id === productId);
    setDraft((prev) => ({
      ...prev,
      productId,
      productName: product?.name ?? "",
      unit: product?.unitName ?? "",
      unitCost: product ? String(product.purchasePrice) : prev.unitCost,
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
      title="Add Product"
      description="Manually add a line item to this return."
      footer={
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={handleSubmit}>
            Add to Return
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
        <div className="grid grid-cols-2 gap-4">
          <Input label="Unit" value={draft.unit} placeholder="—" disabled />
          <Input
            label="Return Quantity"
            type="number"
            min={1}
            value={draft.returnQuantity}
            onChange={(e) => setDraft((prev) => ({ ...prev, returnQuantity: e.target.value }))}
          />
        </div>
        <Input
          label="Unit Cost"
          type="number"
          step={currency.step}
          leftIcon={currency.position === "before" ? currency.symbol : undefined}
          rightIcon={currency.position === "after" ? currency.symbol : undefined}
          value={draft.unitCost}
          onChange={(e) => setDraft((prev) => ({ ...prev, unitCost: e.target.value }))}
        />
      </div>
    </ResponsiveDialog>
  );
}
