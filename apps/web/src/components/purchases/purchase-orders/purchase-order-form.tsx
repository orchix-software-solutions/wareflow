"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash2, Copy, Pencil, Save, Share2 } from "lucide-react";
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
import { useCurrencyFormat } from "@/hooks/general";
import { useSuppliers } from "@/hooks/suppliers";
import { useWarehouseOptions } from "@/hooks/warehouses";
import { useIdConfiguration } from "@/hooks/id-configurations";
import {
  useCreatePurchaseOrder,
  useUpdatePurchaseOrder,
  markPurchaseOrderSent,
  purchaseOrdersKeys,
} from "@/hooks/purchase-orders";
import { PurchaseOrderSummary } from "./po-summary";
import { PurchaseOrderSendDialog } from "./po-send-dialog";
import { PurchaseOrderProductDialog, type PoProductDraft } from "./po-product-dialog";
import { PoStatusBadge } from "./po-status-badge";
import type { CreatePurchaseOrderPayload, PurchaseOrder } from "@/types/purchase-order";

const lineItemSchema = z.object({
  productId: z.string().min(1, "Product is required"),
  productName: z.string(),
  description: z.string(),
  unit: z.string(),
  quantityOrdered: z.coerce.number().int().min(1, "Quantity must be at least 1"),
  unitCost: z.coerce.number().min(0),
  discountAmount: z.coerce.number().min(0),
  taxRate: z.coerce.number().min(0).max(100),
});

const purchaseOrderFormSchema = z.object({
  supplierId: z.string().min(1, "Supplier is required"),
  warehouseId: z.string().min(1, "Warehouse is required"),
  orderDate: z
    .date()
    .nullable()
    .refine((v) => v !== null, { message: "Order date is required" }),
  expectedDate: z.date().nullable(),
  notes: z.string(),
  shippingAmount: z.coerce.number().min(0),
  items: z.array(lineItemSchema).min(1, "Add at least one product"),
});

type PurchaseOrderFormValues = z.infer<typeof purchaseOrderFormSchema>;

interface PurchaseOrderFormProps {
  mode: "create" | "edit";
  purchaseOrder?: PurchaseOrder;
}

const toNum = (v: string) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

function lineTotal(item: {
  quantityOrdered: number;
  unitCost: number;
  discountAmount: number;
  taxRate: number;
}): number {
  const taxable = item.quantityOrdered * item.unitCost - item.discountAmount;
  return taxable + (taxable * item.taxRate) / 100;
}

function toDefaultValues(
  mode: "create" | "edit",
  purchaseOrder?: PurchaseOrder,
): PurchaseOrderFormValues {
  if (mode === "edit" && purchaseOrder) {
    return {
      supplierId: purchaseOrder.supplierId,
      warehouseId: purchaseOrder.warehouseId,
      orderDate: new Date(purchaseOrder.orderDate),
      expectedDate: purchaseOrder.expectedDate ? new Date(purchaseOrder.expectedDate) : null,
      notes: purchaseOrder.notes ?? "",
      shippingAmount: purchaseOrder.shippingAmount,
      items: purchaseOrder.items.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        description: item.description ?? "",
        unit: item.unit,
        quantityOrdered: item.quantityOrdered,
        unitCost: item.unitCost,
        discountAmount: item.discountAmount,
        taxRate: item.taxRate,
      })),
    };
  }
  return {
    supplierId: "",
    warehouseId: "",
    orderDate: new Date(),
    expectedDate: null,
    notes: "",
    shippingAmount: 0,
    items: [],
  };
}

function toDraft(item: PurchaseOrderFormValues["items"][number]): PoProductDraft {
  return {
    productId: item.productId,
    productName: item.productName,
    description: item.description,
    unit: item.unit,
    quantityOrdered: String(item.quantityOrdered),
    unitCost: String(item.unitCost),
    discountAmount: String(item.discountAmount),
    taxRate: String(item.taxRate),
  };
}

export function PurchaseOrderForm({ mode, purchaseOrder }: PurchaseOrderFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const currency = useCurrencyFormat();

  const { data: suppliersPage } = useSuppliers({
    limit: 100,
    status: "active",
    sortby: "name",
    order: "asc",
  });
  const { data: warehouses = [] } = useWarehouseOptions();
  const { data: idConfig } = useIdConfiguration("purchase_orders");

  const createPurchaseOrder = useCreatePurchaseOrder();
  const updatePurchaseOrder = useUpdatePurchaseOrder(purchaseOrder?.id ?? "");

  const supplierOptions = (suppliersPage?.data ?? []).map((s) => ({ label: s.name, value: s.id }));
  const warehouseOptions = warehouses.map((w) => ({ label: w.name, value: w.id }));

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<PurchaseOrderFormValues>({
    resolver: zodResolver(purchaseOrderFormSchema),
    defaultValues: toDefaultValues(mode, purchaseOrder),
  });

  const { fields, append, update, remove, insert } = useFieldArray({ control, name: "items" });

  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [intent, setIntent] = useState<"draft" | "save" | "share" | null>(null);
  const [shareDialogPo, setShareDialogPo] = useState<
    import("@/types/purchase-order").PurchaseOrder | null
  >(null);

  const isLocked =
    mode === "edit" &&
    (purchaseOrder?.status === "received" || purchaseOrder?.status === "cancelled");

  const subtotal = fields.reduce((sum, item) => sum + item.quantityOrdered * item.unitCost, 0);
  const discountAmount = fields.reduce((sum, item) => sum + item.discountAmount, 0);
  const taxAmount = fields.reduce(
    (sum, item) =>
      sum + (item.quantityOrdered * item.unitCost - item.discountAmount) * (item.taxRate / 100),
    0,
  );

  function openAddProduct() {
    setEditingIndex(null);
    setProductDialogOpen(true);
  }

  function openEditProduct(index: number) {
    setEditingIndex(index);
    setProductDialogOpen(true);
  }

  function submitProductDialog(draft: PoProductDraft) {
    const item = {
      productId: draft.productId,
      productName: draft.productName,
      description: draft.description,
      unit: draft.unit,
      quantityOrdered: toNum(draft.quantityOrdered),
      unitCost: toNum(draft.unitCost),
      discountAmount: toNum(draft.discountAmount),
      taxRate: toNum(draft.taxRate),
    };
    if (editingIndex !== null) {
      update(editingIndex, item);
    } else {
      append(item);
    }
  }

  function duplicateRow(index: number) {
    const item = fields[index];
    if (!item) return;
    insert(index + 1, {
      productId: item.productId,
      productName: item.productName,
      description: item.description,
      unit: item.unit,
      quantityOrdered: item.quantityOrdered,
      unitCost: item.unitCost,
      discountAmount: item.discountAmount,
      taxRate: item.taxRate,
    });
  }

  async function doSave(values: PurchaseOrderFormValues): Promise<PurchaseOrder | undefined> {
    const payload: CreatePurchaseOrderPayload = {
      supplierId: values.supplierId,
      warehouseId: values.warehouseId,
      orderDate: (values.orderDate as Date).toISOString(),
      expectedDate: values.expectedDate ? values.expectedDate.toISOString() : null,
      notes: values.notes.trim() || null,
      shippingAmount: values.shippingAmount,
      items: values.items.map((item) => ({
        productId: item.productId,
        description: item.description.trim() || null,
        quantityOrdered: item.quantityOrdered,
        unitCost: item.unitCost,
        discountAmount: item.discountAmount,
        taxRate: item.taxRate,
      })),
    };
    try {
      if (mode === "create") {
        const created = await createPurchaseOrder.mutateAsync(payload);
        toast.success({
          title: "Purchase Order Created",
          description: `"${created.poNumber}" has been created successfully.`,
        });
        return created;
      }
      const updated = await updatePurchaseOrder.mutateAsync(payload);
      toast.success({
        title: "Purchase Order Updated",
        description: "Your changes have been saved.",
      });
      return updated;
    } catch (error) {
      toast.error({
        title:
          mode === "create" ? "Could Not Create Purchase Order" : "Could Not Update Purchase Order",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
      return undefined;
    }
  }

  const onSaveDraft = handleSubmit(async (values) => {
    setIntent("draft");
    const saved = await doSave(values);
    setIntent(null);
    if (saved) router.push("/dashboard/purchases/purchase-orders");
  });

  const onSave = handleSubmit(async (values) => {
    setIntent("save");
    const saved = await doSave(values);
    setIntent(null);
    if (saved) router.push("/dashboard/purchases/purchase-orders");
  });

  const onSaveAndShare = handleSubmit(async (values) => {
    setIntent("share");
    const saved = await doSave(values);
    if (saved) {
      try {
        await markPurchaseOrderSent(saved.id);
        await queryClient.invalidateQueries({ queryKey: purchaseOrdersKeys.lists() });
      } catch (err) {
        toast.error({
          title: "Status Update Failed",
          description: err instanceof Error ? err.message : "Could not mark order as sent.",
        });
      }
      setShareDialogPo(saved);
    }
    setIntent(null);
  });

  const poNumber =
    mode === "edit"
      ? (purchaseOrder?.poNumber ?? "—")
      : idConfig?.isEnabled
        ? idConfig.preview
        : "Auto-generated";

  const lineColumns: Column<(typeof fields)[number]>[] = [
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
      id: "description",
      header: "Description",
      accessor: (row) => <span className="text-slate-600">{row.description || "—"}</span>,
      minWidth: "180px",
      hideOnMobile: true,
    },
    {
      id: "unit",
      header: "Unit",
      accessor: (row) => <span className="text-slate-600">{row.unit || "—"}</span>,
      width: "90px",
      hideOnMobile: true,
    },
    {
      id: "quantity",
      header: "Ordered Qty",
      accessor: (row) => row.quantityOrdered,
      align: "right",
      width: "100px",
    },
    {
      id: "unitCost",
      header: "Unit Cost",
      accessor: (row) => currency.format(row.unitCost),
      align: "right",
      width: "120px",
    },
    {
      id: "discount",
      header: "Discount",
      accessor: (row) => currency.format(row.discountAmount),
      align: "right",
      width: "110px",
      hideOnMobile: true,
    },
    {
      id: "lineTotal",
      header: "Line Total",
      accessor: (row) => (
        <span className="font-medium text-slate-900">{currency.format(lineTotal(row))}</span>
      ),
      align: "right",
      width: "120px",
    },
    {
      id: "actions",
      header: "",
      accessor: (row) => {
        const index = fields.indexOf(row);
        return (
          <div className="flex justify-end gap-0.5">
            <button
              type="button"
              onClick={() => openEditProduct(index)}
              aria-label="Edit row"
              title="Edit row"
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => duplicateRow(index)}
              aria-label="Duplicate row"
              title="Duplicate row"
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <Copy className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => remove(index)}
              aria-label="Remove row"
              title="Remove row"
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        );
      },
      align: "right",
      width: "110px",
    },
  ];

  return (
    <>
      <div className="flex flex-col gap-5">
        {isLocked && (
          <Card className="border-amber-200 bg-amber-50 p-4">
            <p className="text-[13px] text-amber-800">
              This purchase order is {purchaseOrder?.status} and can no longer be edited.
            </p>
          </Card>
        )}

        {/* Purchase Information */}
        <Card className="p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold text-slate-900">Purchase Information</h2>
              <p className="mt-0.5 text-[13px] text-slate-500">
                Supplier, destination, and scheduling details for this order.
              </p>
            </div>
            {mode === "edit" && purchaseOrder && <PoStatusBadge status={purchaseOrder.status} />}
          </div>

          <fieldset disabled={isLocked} className="contents">
            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Input label="PO Number" value={poNumber} disabled hint="Auto-generated" />
              <Input
                label="Currency"
                value={currency.symbol}
                disabled
                hint="From General Settings"
              />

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
                  />
                )}
              />

              <Controller
                control={control}
                name="orderDate"
                render={({ field }) => (
                  <DatePicker
                    label="Order Date"
                    required
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.orderDate?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="expectedDate"
                render={({ field }) => (
                  <DatePicker
                    label="Expected Delivery Date"
                    value={field.value}
                    onChange={field.onChange}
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
                    placeholder="Add notes for this purchase order..."
                    rows={3}
                    value={field.value}
                    onChange={field.onChange}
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
              <p className="mt-0.5 text-[13px] text-slate-500">
                Line items for this purchase order.
              </p>
            </div>
            {!isLocked && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={openAddProduct}
              >
                Add Product
              </Button>
            )}
          </div>

          {errors.items?.message && (
            <p className="mt-3 text-[13px] text-red-600">{errors.items.message}</p>
          )}

          <div className="mt-5">
            <DataTable<(typeof fields)[number]>
              columns={lineColumns}
              data={fields}
              getRowId={(row) => row.id}
              density="compact"
              bodyHeight={fields.length > 6 ? "360px" : undefined}
              emptyState={
                <EmptyState
                  title="No Products Added"
                  description="Add a product to start building this purchase order."
                  action={
                    !isLocked ? (
                      <Button
                        variant="outline"
                        onClick={openAddProduct}
                        leftIcon={<Plus className="h-4 w-4" />}
                      >
                        Add Product
                      </Button>
                    ) : undefined
                  }
                />
              }
            />
          </div>
        </Card>

        <PurchaseOrderProductDialog
          open={productDialogOpen}
          onOpenChange={setProductDialogOpen}
          initial={editingIndex !== null ? toDraft(fields[editingIndex]!) : null}
          onSubmit={submitProductDialog}
        />

        {/* Summary */}
        <Card className="p-6">
          <h2 className="text-[15px] font-semibold text-slate-900">Summary</h2>
          <div className="mt-5">
            <Controller
              control={control}
              name="shippingAmount"
              render={({ field }) => (
                <PurchaseOrderSummary
                  subtotal={subtotal}
                  discountAmount={discountAmount}
                  taxAmount={taxAmount}
                  total={subtotal - discountAmount + taxAmount + (field.value || 0)}
                  shippingAmount={field.value}
                  onShippingChange={isLocked ? undefined : (v) => field.onChange(toNum(v))}
                />
              )}
            />
          </div>
        </Card>

        {/* Actions */}
        <div className="flex flex-wrap justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/dashboard/purchases/purchase-orders")}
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
                variant="outline"
                leftIcon={<Save className="h-4 w-4" />}
                isLoading={intent === "save"}
                disabled={intent !== null}
                onClick={onSave}
              >
                Save
              </Button>
              <Button
                type="button"
                leftIcon={<Share2 className="h-4 w-4" />}
                isLoading={intent === "share"}
                disabled={intent !== null}
                onClick={onSaveAndShare}
              >
                Save &amp; Share
              </Button>
            </>
          )}
        </div>
      </div>

      <PurchaseOrderSendDialog
        open={shareDialogPo !== null}
        onOpenChange={(open) => {
          if (!open) setShareDialogPo(null);
        }}
        purchaseOrder={shareDialogPo}
        onSent={(order) => {
          setShareDialogPo(null);
          router.push(`/dashboard/purchases/purchase-orders/${order.id}`);
        }}
      />
    </>
  );
}
