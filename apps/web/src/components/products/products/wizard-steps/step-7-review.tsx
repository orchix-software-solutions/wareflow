"use client";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText } from "lucide-react";
import type { WizardFormValues, WizardStepId } from "../product-wizard";
import type { ProductAttachmentItem } from "@/types/product";
import type { ProductTypeFieldConfig } from "@/types/product-type";

const ALL_PRICING: ProductTypeFieldConfig["pricing"] = {
  purchaseCost: true,
  sellingPrice: true,
  standardCost: true,
};

interface Props {
  values: WizardFormValues;
  specsData: Record<string, string>;
  pendingAttachments: { file: File; type: string }[];
  existingAttachments: ProductAttachmentItem[];
  productTypeName: string | null;
  unitName: string | null;
  warehouseName: string | null;
  pricing?: ProductTypeFieldConfig["pricing"];
  showTax?: boolean;
  onNavigate: (id: WizardStepId) => void;
}

function ReviewSection({
  title,
  stepId,
  onNavigate,
  children,
}: {
  title: string;
  stepId: WizardStepId;
  onNavigate: (id: WizardStepId) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-slate-200 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-[13px] font-semibold text-slate-800">{title}</h3>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onNavigate(stepId)}
          className="text-brand-600 hover:text-brand-700 text-[12px] h-7 px-2"
        >
          Edit
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{children}</div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-0.5 text-[13px] text-slate-800">{value}</p>
    </div>
  );
}

export function Step7Review({
  values,
  specsData,
  pendingAttachments,
  existingAttachments,
  productTypeName,
  unitName,
  warehouseName,
  pricing = ALL_PRICING,
  showTax = true,
  onNavigate,
}: Props) {
  const specEntries = Object.entries(specsData).filter(([, v]) => v);
  const allAttachments = existingAttachments.length + pendingAttachments.length;

  return (
    <Card className="p-6">
      <h2 className="text-[15px] font-semibold text-slate-900">Review &amp; Finish</h2>
      <p className="mt-0.5 text-[13px] text-slate-500">Review all details before saving.</p>

      <div className="mt-5 flex flex-col gap-4">
        <ReviewSection title="General" stepId="general" onNavigate={onNavigate}>
          <Field label="Name" value={values.name} />
          <Field label="SKU" value={values.sku} />
          <Field label="Barcode" value={values.barcode} />
          <Field label="Product Type" value={productTypeName} />
          <Field label="Status" value={values.status} />
          <Field label="Description" value={values.description} />
        </ReviewSection>

        {specEntries.length > 0 && (
          <ReviewSection title="Specifications" stepId="specifications" onNavigate={onNavigate}>
            {specEntries.map(([k, v]) => (
              <Field key={k} label={k} value={v} />
            ))}
          </ReviewSection>
        )}

        <ReviewSection title="Units &amp; Inventory" stepId="units" onNavigate={onNavigate}>
          <Field label="Inventory Unit" value={unitName} />
          <Field label="Track Inventory" value={values.trackInventory === "yes" ? "Yes" : "No"} />
          {values.trackInventory === "yes" && (
            <>
              <Field label="Warehouse" value={warehouseName} />
              <Field label="Opening Stock" value={values.openingStock || "0"} />
              <Field label="Reorder Level" value={values.reorderLevel || "0"} />
              <Field label="Safety Stock" value={values.safetyStock || "0"} />
              <Field label="Min Stock" value={values.minStock || "0"} />
              <Field label="Max Stock" value={values.maxStock || "0"} />
            </>
          )}
        </ReviewSection>

        <ReviewSection title="Pricing" stepId="pricing" onNavigate={onNavigate}>
          {pricing.purchaseCost && <Field label="Purchase Cost" value={values.costPrice} />}
          {pricing.sellingPrice && <Field label="Selling Price" value={values.sellingPrice} />}
          {pricing.standardCost && <Field label="Standard Cost" value={values.standardCost} />}
          {showTax && (
            <>
              <Field label="Tax Category" value={values.taxCategory} />
              <Field label="HSN Code" value={values.hsnCode} />
              <Field label="GST %" value={values.gstPercentage} />
            </>
          )}
        </ReviewSection>

        {allAttachments > 0 && (
          <ReviewSection
            title={`Attachments (${allAttachments})`}
            stepId="attachments"
            onNavigate={onNavigate}
          >
            <div className="sm:col-span-2 flex flex-col gap-1">
              {existingAttachments.map((a) => (
                <div key={a.id} className="flex items-center gap-2 text-[13px] text-slate-600">
                  <FileText className="h-3.5 w-3.5 shrink-0" />
                  {a.fileName}
                </div>
              ))}
              {pendingAttachments.map((a, i) => (
                <div key={i} className="flex items-center gap-2 text-[13px] text-brand-600">
                  <FileText className="h-3.5 w-3.5 shrink-0" />
                  {a.file.name} <span className="text-[11px]">(pending)</span>
                </div>
              ))}
            </div>
          </ReviewSection>
        )}
      </div>
    </Card>
  );
}
