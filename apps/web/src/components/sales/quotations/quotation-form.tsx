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
import { useCustomerOptions } from "@/hooks/customers";
import {
  useCreateQuotation,
  useUpdateQuotation,
  markQuotationSent,
  quotationsKeys,
} from "@/hooks/quotations";
import { QuotationSummary } from "./quotation-summary";
import { QuotationSendDialog } from "./quotation-send-dialog";
import { QuotationProductDialog, type QuotationProductDraft } from "./quotation-product-dialog";
import { QuotationStatusBadge } from "./quotation-status-badge";
import type { Quotation } from "@/types/quotation";

const lineItemSchema = z.object({
  productId: z.string().min(1, "Product is required"),
  productName: z.string(),
  sku: z.string(),
  description: z.string(),
  unit: z.string(),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1"),
  unitPrice: z.coerce.number().min(0),
  discountAmount: z.coerce.number().min(0),
  taxRate: z.coerce.number().min(0).max(100),
});

const quotationFormSchema = z.object({
  customerId: z.string().min(1, "Customer is required"),
  issueDate: z
    .date()
    .nullable()
    .refine((v) => v !== null, { message: "Issue date is required" }),
  expiryDate: z.date().nullable(),
  reference: z.string(),
  notes: z.string(),
  termsAndConditions: z.string(),
  items: z.array(lineItemSchema).min(1, "Add at least one product"),
});

type QuotationFormValues = z.infer<typeof quotationFormSchema>;

interface QuotationFormProps {
  mode: "create" | "edit";
  quotation?: Quotation;
}

const toNum = (v: string) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

function lineTotal(item: {
  quantity: number;
  unitPrice: number;
  discountAmount: number;
  taxRate: number;
}): number {
  const taxable = item.quantity * item.unitPrice - item.discountAmount;
  return taxable + (taxable * item.taxRate) / 100;
}

function toDefaultValues(mode: "create" | "edit", quotation?: Quotation): QuotationFormValues {
  if (mode === "edit" && quotation) {
    return {
      customerId: quotation.customerId,
      issueDate: new Date(quotation.issueDate),
      expiryDate: quotation.expiryDate ? new Date(quotation.expiryDate) : null,
      reference: quotation.reference ?? "",
      notes: quotation.notes ?? "",
      termsAndConditions: quotation.termsAndConditions ?? "",
      items: quotation.items.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        sku: item.sku ?? "",
        description: item.description ?? "",
        unit: item.unit,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        discountAmount: item.discountAmount,
        taxRate: item.taxRate,
      })),
    };
  }
  return {
    customerId: "",
    issueDate: new Date(),
    expiryDate: null,
    reference: "",
    notes: "",
    termsAndConditions: "",
    items: [],
  };
}

function toDraft(item: QuotationFormValues["items"][number]): QuotationProductDraft {
  return {
    productId: item.productId,
    productName: item.productName,
    sku: item.sku,
    description: item.description,
    unit: item.unit,
    quantity: String(item.quantity),
    unitPrice: String(item.unitPrice),
    discountAmount: String(item.discountAmount),
    taxRate: String(item.taxRate),
  };
}

export function QuotationForm({ mode, quotation }: QuotationFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const currency = useCurrencyFormat();

  const customerOptions = useCustomerOptions();

  const createQuotation = useCreateQuotation();
  const updateQuotation = useUpdateQuotation(quotation?.id ?? "");

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<QuotationFormValues>({
    resolver: zodResolver(quotationFormSchema),
    defaultValues: toDefaultValues(mode, quotation),
  });

  const { fields, append, update, remove, insert } = useFieldArray({ control, name: "items" });

  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [intent, setIntent] = useState<"draft" | "save" | "share" | null>(null);
  const [shareDialogQuotation, setShareDialogQuotation] = useState<Quotation | null>(null);

  const isLocked =
    mode === "edit" &&
    (quotation?.status === "accepted" ||
      quotation?.status === "rejected" ||
      quotation?.status === "cancelled");

  const subtotal = fields.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const discountAmount = fields.reduce((sum, item) => sum + item.discountAmount, 0);
  const taxAmount = fields.reduce(
    (sum, item) =>
      sum + (item.quantity * item.unitPrice - item.discountAmount) * (item.taxRate / 100),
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

  function submitProductDialog(draft: QuotationProductDraft) {
    const item = {
      productId: draft.productId,
      productName: draft.productName,
      sku: draft.sku,
      description: draft.description,
      unit: draft.unit,
      quantity: toNum(draft.quantity),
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
      sku: item.sku,
      description: item.description,
      unit: item.unit,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      discountAmount: item.discountAmount,
      taxRate: item.taxRate,
    });
  }

  async function doSave(values: QuotationFormValues): Promise<Quotation | undefined> {
    const payload = {
      customerId: values.customerId,
      issueDate: (values.issueDate as Date).toISOString(),
      expiryDate: values.expiryDate ? values.expiryDate.toISOString() : null,
      reference: values.reference.trim() || null,
      notes: values.notes.trim() || null,
      termsAndConditions: values.termsAndConditions.trim() || null,
      items: values.items.map((item) => ({
        productId: item.productId,
        sku: item.sku,
        description: item.description.trim() || null,
        quantity: item.quantity,
        unit: item.unit,
        unitPrice: item.unitPrice,
        discountAmount: item.discountAmount,
        taxRate: item.taxRate,
      })),
    };
    try {
      if (mode === "create") {
        const created = await createQuotation.mutateAsync(payload);
        toast.success({
          title: "Quotation Created",
          description: `"${created.quotationNumber}" has been created successfully.`,
        });
        return created;
      }
      const updated = await updateQuotation.mutateAsync(payload);
      toast.success({ title: "Quotation Updated", description: "Your changes have been saved." });
      return updated;
    } catch (error) {
      toast.error({
        title: mode === "create" ? "Could Not Create Quotation" : "Could Not Update Quotation",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
      return undefined;
    }
  }

  const onSaveDraft = handleSubmit(async (values) => {
    setIntent("draft");
    const saved = await doSave(values);
    setIntent(null);
    if (saved) router.push("/dashboard/sales/quotations");
  });

  const onSave = handleSubmit(async (values) => {
    setIntent("save");
    const saved = await doSave(values);
    setIntent(null);
    if (saved) router.push("/dashboard/sales/quotations");
  });

  const onSaveAndShare = handleSubmit(async (values) => {
    setIntent("share");
    const saved = await doSave(values);
    if (saved) {
      try {
        await markQuotationSent(saved.id);
        await queryClient.invalidateQueries({ queryKey: quotationsKeys.lists() });
      } catch (err) {
        toast.error({
          title: "Status Update Failed",
          description: err instanceof Error ? err.message : "Could not mark quotation as sent.",
        });
      }
      setShareDialogQuotation(saved);
    }
    setIntent(null);
  });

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
      header: "Qty",
      accessor: (row) => row.quantity,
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
              This quotation is {quotation?.status} and can no longer be edited.
            </p>
          </Card>
        )}

        {/* Quotation Information */}
        <Card className="p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold text-slate-900">Quotation Information</h2>
              <p className="mt-0.5 text-[13px] text-slate-500">
                Customer and scheduling details for this quotation.
              </p>
            </div>
            {mode === "edit" && quotation && <QuotationStatusBadge status={quotation.status} />}
          </div>

          <fieldset disabled={isLocked} className="contents">
            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Input
                label="Currency"
                value={currency.symbol}
                disabled
                hint="From General Settings"
              />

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
                name="issueDate"
                render={({ field }) => (
                  <DatePicker
                    label="Issue Date"
                    required
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.issueDate?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="expiryDate"
                render={({ field }) => (
                  <DatePicker label="Expiry Date" value={field.value} onChange={field.onChange} />
                )}
              />

              <Controller
                control={control}
                name="reference"
                render={({ field }) => (
                  <Input
                    label="Reference"
                    placeholder="e.g. PO-12345"
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </div>

            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Controller
                control={control}
                name="notes"
                render={({ field }) => (
                  <Textarea
                    label="Notes"
                    placeholder="Add notes for this quotation..."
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
                    label="Terms &amp; Conditions"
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
              <p className="mt-0.5 text-[13px] text-slate-500">Line items for this quotation.</p>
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
                  description="Add a product to start building this quotation."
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

        <QuotationProductDialog
          open={productDialogOpen}
          onOpenChange={setProductDialogOpen}
          initial={editingIndex !== null ? toDraft(fields[editingIndex]!) : null}
          onSubmit={submitProductDialog}
        />

        {/* Summary */}
        <Card className="p-6">
          <h2 className="text-[15px] font-semibold text-slate-900">Summary</h2>
          <div className="mt-5">
            <QuotationSummary
              subtotal={subtotal}
              discountAmount={discountAmount}
              taxAmount={taxAmount}
              total={subtotal - discountAmount + taxAmount}
            />
          </div>
        </Card>

        {/* Actions */}
        <div className="flex flex-wrap justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/dashboard/sales/quotations")}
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

      <QuotationSendDialog
        open={shareDialogQuotation !== null}
        onOpenChange={(open) => {
          if (!open) setShareDialogQuotation(null);
        }}
        quotation={shareDialogQuotation}
        onSent={(sent) => {
          setShareDialogQuotation(null);
          router.push(`/dashboard/sales/quotations/${sent.id}`);
        }}
      />
    </>
  );
}
