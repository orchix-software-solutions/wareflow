"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useFieldArray, useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Save, CheckCircle2, Trash2 } from "lucide-react";
import { toast } from "@/lib/toast";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { DatePicker } from "@/components/ui/date-picker/date-picker";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/common/data-table";
import type { Column } from "@/components/common/data-table";
import { EmptyState } from "@/components/common/empty-state";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { useCurrencyFormat } from "@/hooks/general";
import { useSuppliers } from "@/hooks/suppliers";
import { useWarehouseOptions } from "@/hooks/warehouses";
import { useGoodsReceipts, useGoodsReceipt } from "@/hooks/goods-received";
import { usePurchaseOrders, usePurchaseOrder } from "@/hooks/purchase-orders";
import {
  useCreatePurchaseReturn,
  useUpdatePurchaseReturn,
  useCompletePurchaseReturn,
} from "@/hooks/purchase-returns";
import { PurchaseReturnStatusBadge } from "./purchase-return-status-badge";
import { RemainingQtyCell } from "./pr-remaining-qty-cell";
import { PrManualItemDialog, type PrManualItemDraft } from "./pr-manual-item-dialog";
import type { CreatePurchaseReturnPayload, PurchaseReturn } from "@/types/purchase-return";

type SourceMode = "goods_receipt" | "purchase_order" | "manual";

const lineItemSchema = z.object({
  productId: z.string().min(1, "Product is required"),
  productName: z.string(),
  unit: z.string().min(1, "Unit is required"),
  purchaseOrderItemId: z.string().optional(),
  goodsReceiptItemId: z.string().optional(),
  quantityReceived: z.coerce.number().min(0),
  returnQuantity: z.coerce.number().int().positive("Return quantity must be greater than zero"),
  unitCost: z.coerce.number().min(0),
});

const purchaseReturnFormSchema = z.object({
  supplierId: z.string().min(1, "Supplier is required"),
  warehouseId: z.string().min(1, "Warehouse is required"),
  purchaseOrderId: z.string().nullable(),
  goodsReceiptId: z.string().nullable(),
  returnDate: z
    .date()
    .nullable()
    .refine((v) => v !== null, { message: "Return date is required" }),
  reason: z.string(),
  notes: z.string(),
  items: z.array(lineItemSchema).min(1, "Add at least one product"),
});

type PurchaseReturnFormValues = z.infer<typeof purchaseReturnFormSchema>;
type LineItemValue = PurchaseReturnFormValues["items"][number];

interface PurchaseReturnFormProps {
  mode: "create" | "edit";
  purchaseReturn?: PurchaseReturn;
}

const toNum = (v: string) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

/** Local YYYY-MM-DD (no UTC shift) — matches the API's plain date column. */
function toYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function toDefaultValues(
  mode: "create" | "edit",
  purchaseReturn?: PurchaseReturn,
): PurchaseReturnFormValues {
  if (mode === "edit" && purchaseReturn) {
    return {
      supplierId: purchaseReturn.supplierId,
      warehouseId: purchaseReturn.warehouseId,
      purchaseOrderId: purchaseReturn.purchaseOrderId,
      goodsReceiptId: purchaseReturn.goodsReceiptId,
      returnDate: new Date(purchaseReturn.returnDate),
      reason: purchaseReturn.reason ?? "",
      notes: purchaseReturn.notes ?? "",
      items: purchaseReturn.items.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        unit: item.unit,
        purchaseOrderItemId: item.purchaseOrderItemId ?? undefined,
        goodsReceiptItemId: item.goodsReceiptItemId ?? undefined,
        quantityReceived: item.quantityReceived,
        returnQuantity: item.returnQuantity,
        unitCost: item.unitCost,
      })),
    };
  }
  return {
    supplierId: "",
    warehouseId: "",
    purchaseOrderId: null,
    goodsReceiptId: null,
    returnDate: new Date(),
    reason: "",
    notes: "",
    items: [],
  };
}

function toPayload(values: PurchaseReturnFormValues): CreatePurchaseReturnPayload {
  return {
    supplierId: values.supplierId,
    warehouseId: values.warehouseId,
    purchaseOrderId: values.purchaseOrderId,
    goodsReceiptId: values.goodsReceiptId,
    returnDate: toYmd(values.returnDate as Date),
    reason: values.reason.trim() || null,
    notes: values.notes.trim() || null,
    items: values.items.map((item) => ({
      productId: item.productId,
      purchaseOrderItemId: item.purchaseOrderItemId || undefined,
      goodsReceiptItemId: item.goodsReceiptItemId || undefined,
      unit: item.unit,
      returnQuantity: item.returnQuantity,
      unitCost: item.unitCost,
    })),
  };
}

/** True if any line tied to a purchase order item is asking for more than what's left to return. */
function itemsExceedRemaining(
  items: LineItemValue[],
  remainingMap: Record<string, number | undefined>,
): boolean {
  return items.some((item) => {
    if (!item.purchaseOrderItemId) return false;
    const remaining = remainingMap[item.purchaseOrderItemId];
    return remaining !== undefined && item.returnQuantity > remaining;
  });
}

function ReferenceField({
  label,
  number,
  href,
}: {
  label: string;
  number: string | null | undefined;
  href: string;
}) {
  return (
    <div>
      <span className="mb-1.5 block text-[13px] font-medium text-slate-900">{label}</span>
      {number ? (
        <Link href={href} className="text-[14px] font-medium text-brand-700 hover:underline">
          {number}
        </Link>
      ) : (
        <span className="text-[14px] text-slate-400">—</span>
      )}
    </div>
  );
}

export function PurchaseReturnForm({ mode, purchaseReturn }: PurchaseReturnFormProps) {
  const router = useRouter();
  const currency = useCurrencyFormat();

  const { data: suppliersPage } = useSuppliers({
    limit: 100,
    status: "active",
    sortby: "name",
    order: "asc",
  });
  const { data: warehouses = [] } = useWarehouseOptions();
  const supplierOptions = (suppliersPage?.data ?? []).map((s) => ({ label: s.name, value: s.id }));
  const warehouseOptions = warehouses.map((w) => ({ label: w.name, value: w.id }));

  const createPurchaseReturn = useCreatePurchaseReturn();
  const updatePurchaseReturn = useUpdatePurchaseReturn(purchaseReturn?.id ?? "");
  const completePurchaseReturn = useCompletePurchaseReturn();

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<PurchaseReturnFormValues>({
    resolver: zodResolver(purchaseReturnFormSchema),
    defaultValues: toDefaultValues(mode, purchaseReturn),
  });

  const { fields, append, remove, replace } = useFieldArray({ control, name: "items" });
  const watchedItems = useWatch({ control, name: "items" }) ?? [];
  const watchedPurchaseOrderId = useWatch({ control, name: "purchaseOrderId" });
  const watchedGoodsReceiptId = useWatch({ control, name: "goodsReceiptId" });

  const isLocked = mode === "edit" && purchaseReturn?.status !== "draft";
  const isSourced = Boolean(watchedPurchaseOrderId || watchedGoodsReceiptId);

  // ---- Source selection (create mode only) --------------------------------
  const [sourceMode, setSourceMode] = useState<SourceMode>("goods_receipt");
  const [selectedGrId, setSelectedGrId] = useState("");
  const [selectedPoId, setSelectedPoId] = useState("");
  const appliedSourceRef = useRef<string | null>(null);

  const { data: grPage } = useGoodsReceipts({ status: "confirmed", limit: 100 });
  const grOptions = (grPage?.data ?? []).map((gr) => ({
    label: `${gr.grNumber} — ${gr.supplierName}`,
    value: gr.id,
  }));
  const { data: grDetail } = useGoodsReceipt(selectedGrId);
  const { data: grPoDetail } = usePurchaseOrder(grDetail?.purchaseOrderId);

  const { data: poPartialPage } = usePurchaseOrders({ status: "partially_received", limit: 100 });
  const { data: poReceivedPage } = usePurchaseOrders({ status: "received", limit: 100 });
  const poOptions = [...(poPartialPage?.data ?? []), ...(poReceivedPage?.data ?? [])].map((po) => ({
    label: `${po.poNumber} — ${po.supplierName}`,
    value: po.id,
  }));
  const { data: selectedPoDetail } = usePurchaseOrder(selectedPoId || undefined);

  useEffect(() => {
    if (mode !== "create") return;
    if (!grDetail || !grPoDetail) return;
    if (grDetail.id !== selectedGrId || grPoDetail.id !== grDetail.purchaseOrderId) return;
    const marker = `gr:${grDetail.id}`;
    if (appliedSourceRef.current === marker) return;
    appliedSourceRef.current = marker;

    setValue("supplierId", grPoDetail.supplierId);
    setValue("warehouseId", grDetail.warehouseId);
    setValue("purchaseOrderId", grDetail.purchaseOrderId);
    setValue("goodsReceiptId", grDetail.id);
    replace(
      grDetail.items.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        unit: item.unit,
        purchaseOrderItemId: item.purchaseOrderItemId,
        goodsReceiptItemId: item.id,
        quantityReceived: item.quantityReceived,
        returnQuantity: 0,
        unitCost: grPoDetail.items.find((i) => i.id === item.purchaseOrderItemId)?.unitCost ?? 0,
      })),
    );
  }, [mode, grDetail, grPoDetail, selectedGrId, setValue, replace]);

  useEffect(() => {
    if (mode !== "create") return;
    if (!selectedPoDetail) return;
    if (selectedPoDetail.id !== selectedPoId) return;
    const marker = `po:${selectedPoDetail.id}`;
    if (appliedSourceRef.current === marker) return;
    appliedSourceRef.current = marker;

    setValue("supplierId", selectedPoDetail.supplierId);
    setValue("warehouseId", selectedPoDetail.warehouseId);
    setValue("purchaseOrderId", selectedPoDetail.id);
    setValue("goodsReceiptId", null);
    replace(
      selectedPoDetail.items
        .filter((item) => item.quantityReceived > 0)
        .map((item) => ({
          productId: item.productId,
          productName: item.productName,
          unit: item.unit,
          purchaseOrderItemId: item.id,
          goodsReceiptItemId: undefined,
          quantityReceived: item.quantityReceived,
          returnQuantity: 0,
          unitCost: item.unitCost,
        })),
    );
  }, [mode, selectedPoDetail, selectedPoId, setValue, replace]);

  function handleSourceModeChange(next: SourceMode) {
    if (next === sourceMode) return;
    setSourceMode(next);
    setSelectedGrId("");
    setSelectedPoId("");
    appliedSourceRef.current = null;
    setValue("purchaseOrderId", null);
    setValue("goodsReceiptId", null);
    replace([]);
  }

  // ---- Line item editing ----------------------------------------------------
  const [manualDialogOpen, setManualDialogOpen] = useState(false);

  function submitManualItem(draft: PrManualItemDraft) {
    append({
      productId: draft.productId,
      productName: draft.productName,
      unit: draft.unit,
      purchaseOrderItemId: undefined,
      goodsReceiptItemId: undefined,
      quantityReceived: 0,
      returnQuantity: toNum(draft.returnQuantity),
      unitCost: toNum(draft.unitCost),
    });
  }

  // purchaseOrderItemId -> live remaining quantity, fed up from each row's RemainingQtyCell.
  const [remainingMap, setRemainingMap] = useState<Record<string, number | undefined>>({});
  function setRemaining(purchaseOrderItemId: string, value: number | undefined) {
    setRemainingMap((prev) =>
      prev[purchaseOrderItemId] === value ? prev : { ...prev, [purchaseOrderItemId]: value },
    );
  }

  const rows = fields.map((f, index) => ({
    ...(watchedItems[index] ?? f),
    id: f.id,
    index,
  }));
  const hasExceedingRow = itemsExceedRemaining(watchedItems, remainingMap);
  const grandTotal = rows.reduce((sum, r) => sum + r.returnQuantity * r.unitCost, 0);

  // ---- Save / Complete --------------------------------------------------------
  const [intent, setIntent] = useState<"draft" | "complete" | null>(null);

  async function persist(values: PurchaseReturnFormValues): Promise<PurchaseReturn | undefined> {
    const payload = toPayload(values);
    try {
      if (mode === "create") {
        const created = await createPurchaseReturn.mutateAsync(payload);
        toast.success({
          title: "Purchase Return Saved",
          description: `"${created.returnNumber}" has been saved as a draft.`,
        });
        return created;
      }
      const updated = await updatePurchaseReturn.mutateAsync(payload);
      toast.success({
        title: "Purchase Return Updated",
        description: "Your changes have been saved.",
      });
      return updated;
    } catch (error) {
      toast.error({
        title: "Could Not Save Purchase Return",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
      return undefined;
    }
  }

  const onSaveDraft = handleSubmit(async (values) => {
    if (itemsExceedRemaining(values.items, remainingMap)) {
      toast.error({
        title: "Cannot Save",
        description: "One or more lines exceed the remaining returnable quantity.",
      });
      return;
    }
    setIntent("draft");
    const saved = await persist(values);
    setIntent(null);
    if (saved && mode === "create") router.push(`/dashboard/purchases/returns/${saved.id}/edit`);
  });

  const onComplete = handleSubmit(async (values) => {
    if (itemsExceedRemaining(values.items, remainingMap)) {
      toast.error({
        title: "Cannot Complete",
        description: "One or more lines exceed the remaining returnable quantity.",
      });
      return;
    }
    setIntent("complete");
    const saved = await persist(values);
    if (saved) {
      try {
        const completed = await completePurchaseReturn.mutateAsync(saved.id);
        toast.success({
          title: "Purchase Return Completed",
          description: `"${completed.returnNumber}" has been completed.`,
        });
        router.push(`/dashboard/purchases/returns/${completed.id}`);
      } catch (error) {
        toast.error({
          title: "Could Not Complete Purchase Return",
          description: error instanceof Error ? error.message : "Something went wrong.",
        });
      }
    }
    setIntent(null);
  });

  const poNumberDisplay =
    mode === "edit"
      ? (purchaseReturn?.poNumber ?? null)
      : sourceMode === "purchase_order"
        ? (selectedPoDetail?.poNumber ?? null)
        : sourceMode === "goods_receipt"
          ? (grPoDetail?.poNumber ?? null)
          : null;
  const purchaseOrderId =
    mode === "edit" ? purchaseReturn?.purchaseOrderId : watchedPurchaseOrderId;

  const grNumberDisplay =
    mode === "edit"
      ? (purchaseReturn?.grNumber ?? null)
      : sourceMode === "goods_receipt"
        ? (grDetail?.grNumber ?? null)
        : null;
  const goodsReceiptId = mode === "edit" ? purchaseReturn?.goodsReceiptId : watchedGoodsReceiptId;

  const lineColumns: Column<(typeof rows)[number]>[] = [
    {
      id: "product",
      header: "Product",
      accessor: (row) => (
        <span className="font-medium text-slate-900">{row.productName || "—"}</span>
      ),
      minWidth: "180px",
      isPrimary: true,
    },
    {
      id: "unit",
      header: "Unit",
      accessor: (row) => <span className="text-slate-600">{row.unit || "—"}</span>,
      width: "80px",
      hideOnMobile: true,
    },
    {
      id: "quantityReceived",
      header: "Qty Received",
      accessor: (row) => (row.purchaseOrderItemId ? row.quantityReceived : "—"),
      align: "right",
      width: "110px",
      hideOnMobile: true,
    },
    {
      id: "remaining",
      header: "Returned / Remaining",
      accessor: (row) =>
        row.purchaseOrderItemId ? (
          <RemainingQtyCell
            purchaseOrderItemId={row.purchaseOrderItemId}
            onRemainingChange={(v) => setRemaining(row.purchaseOrderItemId as string, v)}
          />
        ) : (
          <span className="text-slate-400">—</span>
        ),
      minWidth: "170px",
      hideOnMobile: true,
    },
    {
      id: "returnQuantity",
      header: "Return Qty",
      accessor: (row) => {
        const remaining = row.purchaseOrderItemId
          ? remainingMap[row.purchaseOrderItemId]
          : undefined;
        return (
          <Controller
            control={control}
            name={`items.${row.index}.returnQuantity`}
            render={({ field, fieldState }) => {
              const exceeds = remaining !== undefined && Number(field.value) > remaining;
              return (
                <div className="w-28">
                  <Input
                    type="number"
                    min={1}
                    value={field.value}
                    onChange={(e) => field.onChange(toNum(e.target.value))}
                    disabled={isLocked}
                    error={
                      fieldState.error?.message ||
                      (exceeds ? `Exceeds remaining (${remaining})` : undefined)
                    }
                  />
                </div>
              );
            }}
          />
        );
      },
      width: "150px",
    },
    {
      id: "unitCost",
      header: "Unit Cost",
      accessor: (row) =>
        row.purchaseOrderItemId ? (
          <span className="text-slate-900">{currency.format(row.unitCost)}</span>
        ) : (
          <Controller
            control={control}
            name={`items.${row.index}.unitCost`}
            render={({ field }) => (
              <div className="w-28">
                <Input
                  type="number"
                  step={currency.step}
                  value={field.value}
                  onChange={(e) => field.onChange(toNum(e.target.value))}
                  disabled={isLocked}
                />
              </div>
            )}
          />
        ),
      align: "right",
      width: "140px",
    },
    {
      id: "total",
      header: "Total",
      accessor: (row) => (
        <span className="font-medium text-slate-900">
          {currency.format(row.returnQuantity * row.unitCost)}
        </span>
      ),
      align: "right",
      width: "120px",
    },
    {
      id: "actions",
      header: "",
      accessor: (row) =>
        !isLocked && (
          <button
            type="button"
            onClick={() => remove(row.index)}
            aria-label="Remove row"
            title="Remove row"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        ),
      align: "right",
      width: "50px",
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      {isLocked && (
        <Card className="border-amber-200 bg-amber-50 p-4">
          <p className="text-[13px] text-amber-800">
            This return is {purchaseReturn?.status} and can no longer be edited.
          </p>
        </Card>
      )}

      {mode === "create" && (
        <Card className="p-6">
          <h2 className="text-[15px] font-semibold text-slate-900">Return Source</h2>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Start from a confirmed goods receipt or purchase order to auto-fill line items, or add
            products manually.
          </p>
          <div className="mt-4">
            <SegmentedTabs<SourceMode>
              tabs={[
                { id: "goods_receipt", label: "From Goods Receipt" },
                { id: "purchase_order", label: "From Purchase Order" },
                { id: "manual", label: "Manual" },
              ]}
              activeTab={sourceMode}
              onChange={handleSourceModeChange}
            />
          </div>
          {sourceMode === "goods_receipt" && (
            <div className="mt-4">
              <SearchableSelect
                label="Goods Receipt"
                options={grOptions}
                value={selectedGrId}
                onValueChange={setSelectedGrId}
                placeholder="Select a confirmed goods receipt"
                searchPlaceholder="Search goods receipts..."
              />
            </div>
          )}
          {sourceMode === "purchase_order" && (
            <div className="mt-4">
              <SearchableSelect
                label="Purchase Order"
                options={poOptions}
                value={selectedPoId}
                onValueChange={setSelectedPoId}
                placeholder="Select a partially or fully received purchase order"
                searchPlaceholder="Search purchase orders..."
              />
            </div>
          )}
        </Card>
      )}

      {/* Return Information */}
      <Card className="p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900">Return Information</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Supplier, warehouse, and reference details for this return.
            </p>
          </div>
          {mode === "edit" && purchaseReturn && (
            <PurchaseReturnStatusBadge status={purchaseReturn.status} />
          )}
        </div>

        <fieldset disabled={isLocked} className="contents">
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Controller
              control={control}
              name="supplierId"
              render={({ field }) => (
                <SearchableSelect
                  label="Supplier"
                  required
                  options={supplierOptions}
                  value={field.value}
                  onValueChange={field.onChange}
                  placeholder="Select supplier"
                  searchPlaceholder="Search suppliers..."
                  error={errors.supplierId?.message}
                  disabled={isSourced || isLocked}
                />
              )}
            />
            <Controller
              control={control}
              name="warehouseId"
              render={({ field }) => (
                <SearchableSelect
                  label="Warehouse"
                  required
                  options={warehouseOptions}
                  value={field.value}
                  onValueChange={field.onChange}
                  placeholder="Select warehouse"
                  searchPlaceholder="Search warehouses..."
                  error={errors.warehouseId?.message}
                  disabled={isSourced || isLocked}
                />
              )}
            />

            <ReferenceField
              label="Purchase Order"
              number={poNumberDisplay}
              href={`/dashboard/purchases/purchase-orders/${purchaseOrderId}`}
            />
            <ReferenceField
              label="Goods Receipt"
              number={grNumberDisplay}
              href={`/dashboard/purchases/goods-received/${goodsReceiptId}`}
            />

            <Controller
              control={control}
              name="returnDate"
              render={({ field }) => (
                <DatePicker
                  label="Return Date"
                  required
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.returnDate?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="reason"
              render={({ field }) => (
                <Input label="Reason" placeholder="Why is this being returned?" {...field} />
              )}
            />
          </div>

          <div className="mt-5">
            <Controller
              control={control}
              name="notes"
              render={({ field }) => (
                <Textarea
                  label="Notes"
                  placeholder="Add notes for this return..."
                  rows={3}
                  {...field}
                />
              )}
            />
          </div>
        </fieldset>
      </Card>

      {/* Products */}
      <Card className="p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900">Products</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">Line items for this return.</p>
          </div>
          {!isSourced && !isLocked && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setManualDialogOpen(true)}
            >
              Add Product
            </Button>
          )}
        </div>

        {errors.items?.message && (
          <p className="mt-3 text-[13px] text-red-600">{errors.items.message}</p>
        )}

        <div className="mt-5">
          <DataTable<(typeof rows)[number]>
            columns={lineColumns}
            data={rows}
            getRowId={(row) => row.id}
            density="compact"
            bodyHeight={rows.length > 6 ? "360px" : undefined}
            emptyState={
              <EmptyState
                title="No Products Added"
                description="Pick a goods receipt or purchase order above, or add a product manually."
              />
            }
          />
        </div>
      </Card>

      <PrManualItemDialog
        open={manualDialogOpen}
        onOpenChange={setManualDialogOpen}
        onSubmit={submitManualItem}
      />

      {/* Summary */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Summary</h2>
        <div className="mt-5 flex flex-col gap-3 sm:ml-auto sm:w-80">
          <div className="flex items-center justify-between">
            <span className="text-[13px] text-slate-600">Total Items</span>
            <span className="text-[14px] font-medium text-slate-900">{fields.length}</span>
          </div>
          <div className="mt-1 flex items-center justify-between border-t border-slate-200 pt-3">
            <span className="text-[14px] font-semibold text-slate-900">Grand Total</span>
            <span className="text-[16px] font-bold text-brand-700">
              {currency.format(grandTotal)}
            </span>
          </div>
        </div>
      </Card>

      {/* Actions */}
      <div className="flex flex-wrap justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/dashboard/purchases/returns")}
        >
          Cancel
        </Button>
        {!isLocked && (
          <>
            <Button
              type="button"
              variant="outline"
              leftIcon={<Save className="h-4 w-4" />}
              isLoading={intent === "draft"}
              disabled={intent !== null || hasExceedingRow}
              onClick={onSaveDraft}
            >
              Save Draft
            </Button>
            {mode === "edit" && purchaseReturn?.status === "draft" && (
              <Button
                type="button"
                leftIcon={<CheckCircle2 className="h-4 w-4" />}
                isLoading={intent === "complete"}
                disabled={intent !== null || hasExceedingRow}
                onClick={onComplete}
              >
                Complete Return
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
