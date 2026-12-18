"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash2, Copy, Pencil, Save, CheckCircle } from "lucide-react";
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
import { useCustomerOptions } from "@/hooks/customers";
import { useWarehouseOptions } from "@/hooks/warehouses";
import { useIdConfiguration } from "@/hooks/id-configurations";
import {
  useCreateSalesOrder,
  useUpdateSalesOrder,
  useConfirmSalesOrder,
} from "@/hooks/sales-orders";
import { SalesOrderSummary } from "./so-summary";
import { SoProductDialog, type SoProductDraft } from "./so-product-dialog";
import { SoStatusBadge } from "./so-status-badge";
import type { CreateSalesOrderPayload, SalesOrder } from "@/types/sales-order";

const lineItemSchema = z.object({
  productId: z.string().min(1, "Product is required"),
  productName: z.string(),
  description: z.string(),
  unit: z.string(),
  quantityOrdered: z.coerce.number().int().min(1, "Quantity must be at least 1"),
  unitPrice: z.coerce.number().min(0),
  discountAmount: z.coerce.number().min(0),
  taxRate: z.coerce.number().min(0).max(100),
});

const salesOrderFormSchema = z.object({
  customerId: z.string().min(1, "Customer is required"),
  warehouseId: z.string().min(1, "Warehouse is required"),
  salesPerson: z.string(),
  orderDate: z
    .date()
    .nullable()
    .refine((v) => v !== null, { message: "Order date is required" }),
  expectedDeliveryDate: z.date().nullable(),
  customerReference: z.string(),
  internalReference: z.string(),
  notes: z.string(),
  termsAndConditions: z.string(),
  items: z.array(lineItemSchema).min(1, "Add at least one product"),
});

type SalesOrderFormValues = z.infer<typeof salesOrderFormSchema>;

interface SalesOrderFormProps {
  mode: "create" | "edit";
  salesOrder?: SalesOrder;
}

const toNum = (v: string) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

function lineTotal(item: {
  quantityOrdered: number;
  unitPrice: number;
  discountAmount: number;
  taxRate: number;
}): number {
  const taxable = item.quantityOrdered * item.unitPrice - item.discountAmount;
  return taxable + (taxable * item.taxRate) / 100;
}

function toDefaultValues(mode: "create" | "edit", salesOrder?: SalesOrder): SalesOrderFormValues {
  if (mode === "edit" && salesOrder) {
    return {
      customerId: salesOrder.customerId,
      warehouseId: salesOrder.warehouseId,
      salesPerson: salesOrder.salesPerson ?? "",
      orderDate: new Date(salesOrder.orderDate),
      expectedDeliveryDate: salesOrder.expectedDeliveryDate
        ? new Date(salesOrder.expectedDeliveryDate)
        : null,
      customerReference: salesOrder.customerReference ?? "",
      internalReference: salesOrder.internalReference ?? "",
      notes: salesOrder.notes ?? "",
      termsAndConditions: salesOrder.termsAndConditions ?? "",
      items: salesOrder.items.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        description: item.description ?? "",
        unit: item.unit,
        quantityOrdered: item.quantityOrdered,
        unitPrice: item.unitPrice,
        discountAmount: item.discountAmount,
        taxRate: item.taxRate,
      })),
    };
  }
  return {
    customerId: "",
    warehouseId: "",
    salesPerson: "",
    orderDate: new Date(),
    expectedDeliveryDate: null,
    customerReference: "",
    internalReference: "",
    notes: "",
    termsAndConditions: "",
    items: [],
  };
}

function toDraft(item: SalesOrderFormValues["items"][number]): SoProductDraft {
  return {
    productId: item.productId,
    productName: item.productName,
    description: item.description,
    unit: item.unit,
    quantityOrdered: String(item.quantityOrdered),
    unitPrice: String(item.unitPrice),
    discountAmount: String(item.discountAmount),
    taxRate: String(item.taxRate),
  };
}

export function SalesOrderForm({ mode, salesOrder }: SalesOrderFormProps) {
  const router = useRouter();
  const currency = useCurrencyFormat();

  const customers = useCustomerOptions();
  const { data: warehouses = [] } = useWarehouseOptions();
  const { data: idConfig } = useIdConfiguration("sales_orders");

  const createSalesOrder = useCreateSalesOrder();
  const updateSalesOrder = useUpdateSalesOrder(salesOrder?.id ?? "");
  const confirmSalesOrder = useConfirmSalesOrder();

  const customerOptions = customers;
  const warehouseOptions = warehouses.map((w) => ({ label: w.name, value: w.id }));

  const {
    control,
    handleSubmit,
    register,
    formState: { errors },
  } = useForm<SalesOrderFormValues>({
    resolver: zodResolver(salesOrderFormSchema),
    defaultValues: toDefaultValues(mode, salesOrder),
  });

  const { fields, append, update, remove, insert } = useFieldArray({ control, name: "items" });

  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [intent, setIntent] = useState<"save" | "confirm" | null>(null);

  const isLocked =
    mode === "edit" && (salesOrder?.status === "delivered" || salesOrder?.status === "cancelled");

  const subtotal = fields.reduce((sum, item) => sum + item.quantityOrdered * item.unitPrice, 0);
  const discountAmount = fields.reduce((sum, item) => sum + item.discountAmount, 0);
  const taxAmount = fields.reduce(
    (sum, item) =>
      sum + (item.quantityOrdered * item.unitPrice - item.discountAmount) * (item.taxRate / 100),
    0,
  );
  const total = subtotal - discountAmount + taxAmount;

  function openAddProduct() {
    setEditingIndex(null);
    setProductDialogOpen(true);
  }

  function openEditProduct(index: number) {
    setEditingIndex(index);
    setProductDialogOpen(true);
  }

  function submitProductDialog(draft: SoProductDraft) {
    const item = {
      productId: draft.productId,
      productName: draft.productName,
      description: draft.description,
      unit: draft.unit,
      quantityOrdered: toNum(draft.quantityOrdered),
      unitPrice: toNum(draft.unitPrice),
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
      unitPrice: item.unitPrice,
      discountAmount: item.discountAmount,
      taxRate: item.taxRate,
    });
  }

  async function doSave(values: SalesOrderFormValues): Promise<SalesOrder | undefined> {
    const payload: CreateSalesOrderPayload = {
      customerId: values.customerId,
      warehouseId: values.warehouseId,
      salesPerson: values.salesPerson.trim() || undefined,
      orderDate: (values.orderDate as Date).toISOString(),
      expectedDeliveryDate: values.expectedDeliveryDate
        ? values.expectedDeliveryDate.toISOString()
        : undefined,
      customerReference: values.customerReference.trim() || undefined,
      internalReference: values.internalReference.trim() || undefined,
      notes: values.notes.trim() || undefined,
      termsAndConditions: values.termsAndConditions.trim() || undefined,
      items: values.items.map((item) => ({
        productId: item.productId,
        description: item.description.trim() || undefined,
        quantityOrdered: item.quantityOrdered,
        unitPrice: item.unitPrice,
        discountAmount: item.discountAmount,
        taxRate: item.taxRate,
      })),
    };
    try {
      if (mode === "create") {
        const created = await createSalesOrder.mutateAsync(payload);
        toast.success({
          title: "Sales Order Created",
          description: `"${created.soNumber}" has been created successfully.`,
        });
        return created;
      }
      const updated = await updateSalesOrder.mutateAsync(payload);
      toast.success({ title: "Sales Order Updated", description: "Your changes have been saved." });
      return updated;
    } catch (error) {
      toast.error({
        title: mode === "create" ? "Could Not Create Sales Order" : "Could Not Update Sales Order",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
      return undefined;
    }
  }

  const onSave = handleSubmit(async (values) => {
    setIntent("save");
    const saved = await doSave(values);
    setIntent(null);
    if (saved) router.push(`/dashboard/sales/orders/${saved.id}`);
  });

  const onSaveAndConfirm = handleSubmit(async (values) => {
    setIntent("confirm");
    const saved = await doSave(values);
    if (saved) {
      try {
        await confirmSalesOrder.mutateAsync(saved.id);
        toast.success({
          title: "Sales Order Confirmed",
          description: `"${saved.soNumber}" has been confirmed.`,
        });
      } catch (error) {
        toast.error({
          title: "Could Not Confirm Sales Order",
          description: error instanceof Error ? error.message : "Something went wrong.",
        });
      }
      router.push(`/dashboard/sales/orders/${saved.id}`);
    }
    setIntent(null);
  });

  const soNumber =
    mode === "edit"
      ? (salesOrder?.soNumber ?? "—")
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
      id: "unit",
      header: "SKU / Unit",
      accessor: (row) => <span className="text-slate-600">{row.unit || "—"}</span>,
      width: "100px",
      hideOnMobile: true,
    },
    {
      id: "description",
      header: "Description",
      accessor: (row) => <span className="text-slate-600">{row.description || "—"}</span>,
      minWidth: "160px",
      hideOnMobile: true,
    },
    {
      id: "quantity",
      header: "Qty",
      accessor: (row) => row.quantityOrdered,
      align: "right",
      width: "80px",
    },
    {
      id: "unitPrice",
      header: "Unit Price",
      accessor: (row) => currency.format(row.unitPrice),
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
      id: "taxRate",
      header: "Tax %",
      accessor: (row) => `${row.taxRate}%`,
      align: "right",
      width: "80px",
      hideOnMobile: true,
    },
    {
      id: "lineTotal",
      header: "Total",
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
    <div className="flex flex-col gap-5">
      {isLocked && (
        <Card className="border-amber-200 bg-amber-50 p-4">
          <p className="text-[13px] text-amber-800">
            This sales order is {salesOrder?.status} and can no longer be edited.
          </p>
        </Card>
      )}

      {/* Order Information */}
      <Card className="p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900">Order Information</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Customer, destination, and scheduling details for this order.
            </p>
          </div>
          {mode === "edit" && salesOrder && <SoStatusBadge status={salesOrder.status} />}
        </div>

        <fieldset disabled={isLocked} className="contents">
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Input label="SO Number" value={soNumber} disabled hint="Auto-generated" />
            <Input label="Currency" value={currency.symbol} disabled hint="From General Settings" />

            <Controller
              control={control}
              name="customerId"
              render={({ field }) => (
                <SearchableSelect
                  label="Customer"
                  required
                  options={customerOptions}
                  value={field.value}
                  onValueChange={field.onChange}
                  placeholder="Select customer"
                  searchPlaceholder="Search customers..."
                  error={errors.customerId?.message}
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

            <Input
              label="Sales Person"
              placeholder="Enter sales person name"
              {...register("salesPerson")}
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
              name="expectedDeliveryDate"
              render={({ field }) => (
                <DatePicker
                  label="Expected Delivery Date"
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />

            <Input
              label="Customer Reference"
              placeholder="Customer PO number or reference"
              {...register("customerReference")}
            />
            <Input
              label="Internal Reference"
              placeholder="Internal tracking reference"
              {...register("internalReference")}
            />
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5">
            <Controller
              control={control}
              name="notes"
              render={({ field }) => (
                <Textarea
                  label="Notes"
                  placeholder="Add notes for this sales order..."
                  rows={3}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
            <Controller
              control={control}
              name="termsAndConditions"
              render={({ field }) => (
                <Textarea
                  label="Terms & Conditions"
                  placeholder="Add terms and conditions..."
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
            <p className="mt-0.5 text-[13px] text-slate-500">Line items for this sales order.</p>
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
                description="Add a product to start building this sales order."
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

      <SoProductDialog
        open={productDialogOpen}
        onOpenChange={setProductDialogOpen}
        initial={editingIndex !== null ? toDraft(fields[editingIndex]!) : null}
        onSubmit={submitProductDialog}
      />

      {/* Summary */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Summary</h2>
        <div className="mt-5">
          <SalesOrderSummary
            subtotal={subtotal}
            discountAmount={discountAmount}
            taxAmount={taxAmount}
            total={total}
          />
        </div>
      </Card>

      {/* Actions */}
      <div className="flex flex-wrap justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/dashboard/sales/orders")}
        >
          Cancel
        </Button>
        {!isLocked && (
          <>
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
