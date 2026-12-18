"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Save, CheckCircle, Minus, Plus, AlertTriangle } from "lucide-react";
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
import { usePurchaseOrders, usePurchaseOrder } from "@/hooks/purchase-orders";
import {
  useCreateGoodsReceipt,
  useUpdateGoodsReceipt,
  useConfirmGoodsReceipt,
} from "@/hooks/goods-received";
import { useProduct } from "@/hooks/products";
import { useSpecificationTemplate } from "@/hooks/specification-templates";
import { GrStatusBadge } from "./gr-status-badge";
import { cn } from "@/lib/utils";
import type { GoodsReceipt, GrItemQc } from "@/types/goods-receipt";
import type { SpecificationTemplateField } from "@/types/specification-template";

/** Formats a Date to a local YYYY-MM-DD string (no UTC shift, matches the API's date column). */
function toYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Compact −/＋ stepper for entering a received quantity inside a table cell. */
function QuantityStepper({
  value,
  max,
  disabled,
  onChange,
}: {
  value: number;
  max: number;
  disabled?: boolean;
  onChange: (next: number) => void;
}) {
  const clamp = (n: number) => Math.min(max, Math.max(0, n));
  const btn =
    "flex h-8 w-8 shrink-0 items-center justify-center text-slate-500 transition-colors hover:text-brand-600 disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div
      className={cn(
        "inline-flex h-8 items-center rounded-[8px] border border-slate-200 bg-white",
        disabled && "opacity-60",
      )}
    >
      <button
        type="button"
        className={btn}
        disabled={disabled || value <= 0}
        onClick={() => onChange(clamp(value - 1))}
        aria-label="Decrease received quantity"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <input
        type="number"
        min={0}
        max={max}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(clamp(Number(e.target.value)))}
        className="h-full w-11 border-x border-slate-200 bg-transparent text-center text-[14px] text-slate-900 outline-none focus:outline-none disabled:cursor-not-allowed [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        aria-label="Received quantity"
      />
      <button
        type="button"
        className={btn}
        disabled={disabled || value >= max}
        onClick={() => onChange(clamp(value + 1))}
        aria-label="Increase received quantity"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

interface GrItemRow {
  purchaseOrderItemId: string;
  productId: string;
  productName: string;
  unit: string;
  quantityOrdered: number;
  quantityReceived: number;
  notes: string;
  qcData?: GrItemQc[];
}

/** Whether an actual reading matches the product's expected spec value. Numbers compare by
 *  numeric equality; every other field type by exact (trimmed) string match. Empty = not measured. */
function isMatch(field: SpecificationTemplateField, expected: string, actual: string): boolean {
  if (actual.trim() === "") return false;
  if (field.dataType === "number" || field.dataType === "decimal") {
    const a = Number(actual);
    const e = Number(expected);
    return Number.isFinite(a) && Number.isFinite(e) && a === e;
  }
  return actual.trim() === expected.trim();
}

/** The Actual-value input, typed to match the spec field (select for dropdown/boolean). */
function ActualInput({
  field,
  value,
  flagged,
  disabled,
  onChange,
}: {
  field: SpecificationTemplateField;
  value: string;
  flagged: boolean;
  disabled?: boolean;
  onChange: (v: string) => void;
}) {
  if (field.dataType === "dropdown" && field.dropdownOptions) {
    return (
      <div className="w-40">
        <SearchableSelect
          options={field.dropdownOptions.map((o) => ({ label: o, value: o }))}
          value={value}
          onValueChange={onChange}
          placeholder="Select"
          searchPlaceholder="Search..."
          disabled={disabled}
        />
      </div>
    );
  }
  if (field.dataType === "boolean") {
    return (
      <div className="w-28">
        <SearchableSelect
          options={[
            { label: "Yes", value: "true" },
            { label: "No", value: "false" },
          ]}
          value={value}
          onValueChange={onChange}
          placeholder="—"
          disabled={disabled}
        />
      </div>
    );
  }
  const type =
    field.dataType === "number" || field.dataType === "decimal"
      ? "number"
      : field.dataType === "date"
        ? "date"
        : "text";
  return (
    <input
      type={type}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        "h-8 w-40 rounded-[8px] border bg-white px-2 text-[13px] text-slate-900 outline-none focus:border-brand-500 disabled:cursor-not-allowed disabled:opacity-60 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none",
        flagged ? "border-red-400" : "border-slate-200",
      )}
      placeholder="—"
    />
  );
}

/**
 * Per-line "Expected vs Actual" QC. Expected is this specific product's stored specification
 * value (e.g. GSM 180, Flute Type B) — not the template's Min/Max range. Renders every template
 * field the product has a stored value for. A non-matching Actual is flagged and must be
 * acknowledged before the receipt can be confirmed. Pushes computed qcData up to the parent.
 */
function QcSection({
  row,
  index,
  disabled,
  onChange,
}: {
  row: GrItemRow;
  index: number;
  disabled?: boolean;
  onChange: (index: number, qcData: GrItemQc[]) => void;
}) {
  const { data: product } = useProduct(row.productId);
  const { data: template } = useSpecificationTemplate(
    product?.specificationTemplateId ?? undefined,
  );

  // Only fields this specific product actually has a stored (expected) value for.
  const specFields = (template?.fields ?? [])
    .map((field) => ({ field, expected: product?.specificationsData?.[field.fieldName] ?? "" }))
    .filter((x) => x.expected.trim() !== "");

  const [actuals, setActuals] = useState<Record<string, string>>({});
  const [acks, setAcks] = useState<Record<string, boolean>>({});

  const emit = (nextActuals: Record<string, string>, nextAcks: Record<string, boolean>) => {
    onChange(
      index,
      specFields.map(({ field, expected }) => {
        const actual = nextActuals[field.fieldName] ?? "";
        return {
          fieldName: field.fieldName,
          expected,
          actual,
          matched: isMatch(field, expected, actual),
          acknowledged: nextAcks[field.fieldName] ?? false,
        };
      }),
    );
  };

  // Seed from any previously-saved qcData; re-seed when the field set or expected values load.
  const seedKey = specFields.map((x) => `${x.field.id}:${x.expected}`).join("|");
  useEffect(() => {
    if (specFields.length === 0) return;
    const seededActuals: Record<string, string> = {};
    const seededAcks: Record<string, boolean> = {};
    for (const { field } of specFields) {
      const prev = row.qcData?.find((q) => q.fieldName === field.fieldName);
      seededActuals[field.fieldName] = prev?.actual ?? "";
      seededAcks[field.fieldName] = prev?.acknowledged ?? false;
    }
    setActuals(seededActuals);
    setAcks(seededAcks);
    emit(seededActuals, seededAcks);
  }, [seedKey]);

  if (specFields.length === 0) return null;

  const setActual = (fieldName: string, value: string) => {
    const next = { ...actuals, [fieldName]: value };
    setActuals(next);
    emit(next, acks);
  };
  const setAck = (fieldName: string, value: boolean) => {
    const next = { ...acks, [fieldName]: value };
    setAcks(next);
    emit(actuals, next);
  };

  return (
    <div className="rounded-[10px] border border-slate-200">
      <div className="border-b border-slate-200 px-4 py-2.5">
        <p className="text-[13px] font-semibold text-slate-900">{row.productName}</p>
        <p className="text-[12px] text-slate-500">Quality check — expected vs actual</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b border-slate-100 text-[12px] uppercase tracking-[0.06em] text-slate-500">
              <th className="px-4 py-2 text-left font-medium">Spec</th>
              <th className="px-4 py-2 text-left font-medium">Expected</th>
              <th className="px-4 py-2 text-left font-medium">Actual</th>
              <th className="px-4 py-2 text-left font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {specFields.map(({ field, expected }) => {
              const actual = actuals[field.fieldName] ?? "";
              const matched = isMatch(field, expected, actual);
              const acknowledged = acks[field.fieldName] ?? false;
              const flagged = actual.trim() !== "" && !matched;
              return (
                <tr key={field.id}>
                  <td className="px-4 py-2 text-slate-900">{field.fieldName}</td>
                  <td className="px-4 py-2 font-medium text-slate-700">{expected}</td>
                  <td className="px-4 py-2">
                    <ActualInput
                      field={field}
                      value={actual}
                      flagged={flagged}
                      disabled={disabled}
                      onChange={(v) => setActual(field.fieldName, v)}
                    />
                  </td>
                  <td className="px-4 py-2">
                    {actual.trim() === "" ? (
                      <span className="text-[12px] text-slate-400">Not measured</span>
                    ) : matched ? (
                      <span className="text-[12px] font-medium text-emerald-600">Match</span>
                    ) : (
                      <label className="inline-flex items-center gap-2">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 text-[12px] font-medium",
                            acknowledged ? "text-amber-600" : "text-red-600",
                          )}
                        >
                          <AlertTriangle className="h-3.5 w-3.5" />
                          {acknowledged ? "Accepted" : "Mismatch"}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[12px] text-slate-500">
                          <input
                            type="checkbox"
                            checked={acknowledged}
                            disabled={disabled}
                            onChange={(e) => setAck(field.fieldName, e.target.checked)}
                            className="h-3.5 w-3.5 rounded border-slate-300"
                          />
                          Accept
                        </span>
                      </label>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const grFormSchema = z.object({
  purchaseOrderId: z.string().min(1, "Purchase Order is required"),
  receivedDate: z.date({ required_error: "Received date is required" }),
  notes: z.string(),
});

type GrFormValues = z.infer<typeof grFormSchema>;

interface GoodsReceiptFormProps {
  initialData?: GoodsReceipt;
}

export function GoodsReceiptForm({ initialData }: GoodsReceiptFormProps) {
  const router = useRouter();
  const isEdit = Boolean(initialData);
  const isLocked = initialData?.status === "confirmed";

  const { data: posPage } = usePurchaseOrders({ limit: 100, sortby: "orderDate", order: "desc" });
  const poOptions = (posPage?.data ?? []).map((po) => ({
    label: `${po.poNumber} — ${po.supplierName}`,
    value: po.id,
  }));

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<GrFormValues>({
    resolver: zodResolver(grFormSchema),
    defaultValues: {
      purchaseOrderId: initialData?.purchaseOrderId ?? "",
      receivedDate: initialData?.receivedDate ? new Date(initialData.receivedDate) : new Date(),
      notes: initialData?.notes ?? "",
    },
  });

  const selectedPoId = watch("purchaseOrderId");
  const { data: selectedPo } = usePurchaseOrder(selectedPoId || undefined);

  const [items, setItems] = useState<GrItemRow[]>(() => {
    if (initialData?.items.length) {
      return initialData.items.map((i) => ({
        purchaseOrderItemId: i.purchaseOrderItemId,
        productId: i.productId,
        productName: i.productName,
        unit: i.unit,
        quantityOrdered: i.quantityOrdered,
        quantityReceived: i.quantityReceived,
        notes: i.notes ?? "",
        qcData: i.qcData ?? undefined,
      }));
    }
    return [];
  });

  // Populate items when a PO is selected in create mode
  useEffect(() => {
    if (isEdit || !selectedPo) return;
    setItems(
      selectedPo.items.map((item) => ({
        purchaseOrderItemId: item.id,
        productId: item.productId,
        productName: item.productName,
        unit: item.unit,
        quantityOrdered: item.quantityOrdered,
        quantityReceived: item.quantityOrdered, // default to full quantity
        notes: "",
      })),
    );
  }, [selectedPo, isEdit]);

  const createGR = useCreateGoodsReceipt();
  const updateGR = useUpdateGoodsReceipt(initialData?.id ?? "");
  const confirmGR = useConfirmGoodsReceipt();

  const [intent, setIntent] = useState<"draft" | "confirm" | null>(null);

  function updateItem(index: number, patch: Partial<GrItemRow>) {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  const setItemQc = useCallback((index: number, qcData: GrItemQc[]) => {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, qcData } : item)));
  }, []);

  async function doSave(values: GrFormValues): Promise<GoodsReceipt | undefined> {
    const itemsPayload = items.map((item) => ({
      purchaseOrderItemId: item.purchaseOrderItemId,
      productId: item.productId,
      quantityReceived: item.quantityReceived,
      notes: item.notes.trim() || null,
      qcData: item.qcData ?? null,
    }));

    try {
      if (isEdit && initialData) {
        const updated = await updateGR.mutateAsync({
          receivedDate: toYmd(values.receivedDate),
          notes: values.notes.trim() || null,
          items: itemsPayload,
        });
        toast.success({
          title: "Goods Receipt Updated",
          description: "Your changes have been saved.",
        });
        return updated;
      }

      const warehouseId = selectedPo?.warehouseId ?? "";
      const created = await createGR.mutateAsync({
        purchaseOrderId: values.purchaseOrderId,
        warehouseId,
        receivedDate: toYmd(values.receivedDate),
        notes: values.notes.trim() || null,
        items: itemsPayload,
      });
      toast.success({
        title: "Goods Receipt Created",
        description: `"${created.grNumber}" has been created successfully.`,
      });
      return created;
    } catch (error) {
      toast.error({
        title: isEdit ? "Could Not Update Goods Receipt" : "Could Not Create Goods Receipt",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
      return undefined;
    }
  }

  const onSaveDraft = handleSubmit(async (values) => {
    setIntent("draft");
    const saved = await doSave(values);
    setIntent(null);
    if (saved) router.push("/dashboard/purchases/goods-received");
  });

  const onSaveAndConfirm = handleSubmit(async (values) => {
    // Every non-matching Actual reading must be explicitly acknowledged before confirming.
    const unresolved = items.some((it) =>
      (it.qcData ?? []).some((q) => q.actual.trim() !== "" && !q.matched && !q.acknowledged),
    );
    if (unresolved) {
      toast.error({
        title: "Unacknowledged QC variances",
        description: "Accept each flagged reading (tick “Accept”) or correct it before confirming.",
      });
      return;
    }

    setIntent("confirm");
    const saved = await doSave(values);
    if (!saved) {
      setIntent(null);
      return;
    }
    try {
      await confirmGR.mutateAsync({ id: saved.id, overrideQcFlags: false });
      toast.success({
        title: "Goods Receipt Confirmed",
        description: `"${saved.grNumber}" has been confirmed.`,
      });
      router.push("/dashboard/purchases/goods-received");
    } catch (error) {
      toast.error({
        title: "Could Not Confirm Goods Receipt",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
    setIntent(null);
  });

  const itemColumns: Column<GrItemRow>[] = [
    {
      id: "product",
      header: "Product",
      accessor: (row) => <span className="font-medium text-slate-900">{row.productName}</span>,
      minWidth: "180px",
      isPrimary: true,
    },
    {
      id: "unit",
      header: "Unit",
      accessor: (row) => <span className="text-slate-600">{row.unit}</span>,
      width: "90px",
      hideOnMobile: true,
    },
    {
      id: "orderedQty",
      header: "Ordered Qty",
      accessor: (row) => row.quantityOrdered,
      align: "right",
      width: "110px",
    },
    {
      id: "receivedQty",
      header: "Received Qty",
      accessor: (row, index) => (
        <div className="flex justify-end">
          <QuantityStepper
            value={row.quantityReceived}
            max={row.quantityOrdered}
            disabled={isLocked}
            onChange={(next) => updateItem(index, { quantityReceived: next })}
          />
        </div>
      ),
      align: "right",
      width: "140px",
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      {isLocked && (
        <Card className="border-emerald-200 bg-emerald-50 p-4">
          <p className="text-[13px] text-emerald-800">
            This goods receipt has been confirmed and can no longer be edited.
          </p>
        </Card>
      )}

      {/* Receipt Information */}
      <Card className="p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900">Receipt Information</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Purchase order, receiving date, and notes for this goods receipt.
            </p>
          </div>
          {isEdit && initialData && <GrStatusBadge status={initialData.status} />}
        </div>

        <fieldset disabled={isLocked} className="contents">
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
            {isEdit && <Input label="GR Number" value={initialData?.grNumber ?? "—"} disabled />}

            <Controller
              control={control}
              name="purchaseOrderId"
              render={({ field }) => (
                <SearchableSelect
                  label="Purchase Order"
                  required
                  options={poOptions}
                  value={field.value}
                  onValueChange={field.onChange}
                  placeholder="Select purchase order"
                  searchPlaceholder="Search purchase orders..."
                  error={errors.purchaseOrderId?.message}
                  disabled={isEdit}
                />
              )}
            />

            <Controller
              control={control}
              name="receivedDate"
              render={({ field }) => (
                <DatePicker
                  label="Received Date"
                  required
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.receivedDate?.message}
                />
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
                  placeholder="Add notes for this goods receipt..."
                  rows={3}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </div>
        </fieldset>
      </Card>

      {/* Items */}
      <Card className="p-6">
        <div>
          <h2 className="text-[15px] font-semibold text-slate-900">Items</h2>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Enter the quantity received for each line item.
          </p>
        </div>

        <div className="mt-5">
          <DataTable<GrItemRow>
            columns={itemColumns}
            data={items}
            getRowId={(row) => row.purchaseOrderItemId}
            density="compact"
            bodyHeight={items.length > 6 ? "360px" : undefined}
            emptyState={
              <EmptyState
                title="No Items"
                description={
                  selectedPoId
                    ? "No items found for the selected purchase order."
                    : "Select a purchase order to load its items."
                }
              />
            }
          />
        </div>
      </Card>

      {/* Quality Control — raw-material lines with a spec template.
          QcSections stay mounted while items exist (they fetch + populate qcData);
          the card is hidden until at least one line has QC fields. */}
      {items.length > 0 && (
        <Card className={cn("p-6", !items.some((it) => (it.qcData?.length ?? 0) > 0) && "hidden")}>
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900">Quality Control</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Enter the measured value for each specification. Readings that differ from the
              expected value are flagged and must be accepted before confirming.
            </p>
          </div>
          <div className="mt-5 flex flex-col gap-4">
            {items.map((item, index) => (
              <QcSection
                key={item.purchaseOrderItemId}
                row={item}
                index={index}
                disabled={isLocked}
                onChange={setItemQc}
              />
            ))}
          </div>
        </Card>
      )}

      {/* Actions */}
      <div className="flex flex-wrap justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/dashboard/purchases/goods-received")}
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
              disabled={intent !== null}
              onClick={onSaveDraft}
            >
              Save Draft
            </Button>
            <Button
              type="button"
              leftIcon={<CheckCircle className="h-4 w-4" />}
              isLoading={intent === "confirm"}
              disabled={intent !== null}
              onClick={onSaveAndConfirm}
            >
              Save &amp; Confirm
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
