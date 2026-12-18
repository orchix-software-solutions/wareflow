"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Info, FileText, Package, DollarSign, Paperclip, CheckCircle, Check } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { apiClient } from "@/services/api-client";
import { useCreateProduct, useUpdateProduct } from "@/hooks/products";
import { useIdConfiguration } from "@/hooks/id-configurations";
import { useUnits } from "@/hooks/units";
import { useProductTypes } from "@/hooks/product-types";
import { useWarehouseOptions } from "@/hooks/warehouses";
import {
  useSpecificationTemplates,
  useSpecificationTemplate,
} from "@/hooks/specification-templates";
import { useCurrencyFormat } from "@/hooks/general";
import type { Product, ProductAttachmentItem, ItemCategory } from "@/types/product";
import { ITEM_CATEGORY_LABELS } from "@/types/product";
import { DEFAULT_PRODUCT_TYPE_FIELD_CONFIG } from "@/types/product-type";
import type { ProductTypeFieldConfig } from "@/types/product-type";
import { ITEM_CATEGORY_CONFIG, itemBasePath } from "../items/item-config";
import { Step1General } from "./wizard-steps/step-1-general";
import { Step2Specifications } from "./wizard-steps/step-2-specifications";
import { Step3UnitsInventory } from "./wizard-steps/step-3-units-inventory";
import { Step4Pricing } from "./wizard-steps/step-4-pricing";
import { Step6Attachments } from "./wizard-steps/step-6-attachments";
import { Step7Review } from "./wizard-steps/step-7-review";

// ── Schema ────────────────────────────────────────────────────────────────

// Built per-mount: `productTypeId` is required in the generic (product-type) wizard,
// but item modules preset the category and never show a product-type picker.
function makeWizardSchema(itemCategory?: ItemCategory) {
  const cfg = itemCategory ? ITEM_CATEGORY_CONFIG[itemCategory] : null;
  return z
    .object({
      // Step 1
      name: z.string().min(1, "Product name is required").max(150),
      sku: z.string().min(1, "SKU is required").max(60),
      barcode: z.string().max(100).optional(),
      productTypeId: itemCategory
        ? z.string().optional()
        : z.string().min(1, "Product Type is required"),
      description: z.string().max(1000).optional(),
      notes: z.string().max(2000).optional(),
      status: z.enum(["active", "inactive"]),

      // Units & Inventory
      unitId: z.string().min(1, "Inventory unit is required"),
      purchaseUnitId: z.string().optional(),
      salesUnitId: z.string().optional(),
      purchaseConversionFactor: z.string().optional(),
      salesConversionFactor: z.string().optional(),
      trackInventory: z.enum(["yes", "no"]),
      warehouseId: z.string().optional(),
      openingStock: z.string().optional(),
      reorderLevel: z.string().optional(),
      safetyStock: z.string().optional(),
      minStock: z.string().optional(),
      maxStock: z.string().optional(),

      // Pricing
      costPrice: z.string().optional(),
      sellingPrice: z.string().optional(),
      standardCost: z.string().optional(),
      taxCategory: z.string().optional(),
      hsnCode: z.string().max(20).optional(),
      gstPercentage: z.string().optional(),
    })
    .superRefine((values, ctx) => {
      if (values.trackInventory === "yes" && !values.warehouseId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Warehouse is required",
          path: ["warehouseId"],
        });
      }
      // Require a positive conversion factor when the purchase/sales unit differs
      // from the inventory unit.
      const requireFactor = (
        role: "purchase" | "sales",
        unitId: string | undefined,
        factor: string | undefined,
        path: "purchaseConversionFactor" | "salesConversionFactor",
      ) => {
        if (cfg?.conversion !== role) return;
        if (!unitId || unitId === values.unitId) return;
        const n = Number(factor);
        if (!factor || !Number.isFinite(n) || n <= 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Conversion factor is required",
            path: [path],
          });
        }
      };
      requireFactor(
        "purchase",
        values.purchaseUnitId,
        values.purchaseConversionFactor,
        "purchaseConversionFactor",
      );
      requireFactor(
        "sales",
        values.salesUnitId,
        values.salesConversionFactor,
        "salesConversionFactor",
      );
    });
}

export type WizardFormValues = z.infer<ReturnType<typeof makeWizardSchema>>;

// ── Steps config ──────────────────────────────────────────────────────────

export type WizardStepId =
  "general" | "specifications" | "units" | "pricing" | "attachments" | "review";

interface WizardStepDef {
  id: WizardStepId;
  label: string;
  icon: LucideIcon;
  fields: (keyof WizardFormValues)[];
}

// Full step list. The "specifications" step is included only when the selected
// Product Type requires a specification template (see `steps` in the component).
const ALL_STEPS: WizardStepDef[] = [
  {
    id: "general",
    label: "General",
    icon: Info,
    fields: ["name", "sku", "barcode", "productTypeId", "description", "status"],
  },
  { id: "specifications", label: "Specifications", icon: FileText, fields: [] },
  {
    id: "units",
    label: "Units & Inventory",
    icon: Package,
    fields: [
      "unitId",
      "purchaseUnitId",
      "salesUnitId",
      "purchaseConversionFactor",
      "salesConversionFactor",
      "trackInventory",
      "warehouseId",
      "openingStock",
      "reorderLevel",
      "safetyStock",
      "minStock",
      "maxStock",
    ],
  },
  {
    id: "pricing",
    label: "Pricing",
    icon: DollarSign,
    fields: [
      "costPrice",
      "sellingPrice",
      "standardCost",
      "taxCategory",
      "hsnCode",
      "gstPercentage",
    ],
  },
  { id: "attachments", label: "Attachments", icon: Paperclip, fields: [] },
  { id: "review", label: "Review", icon: CheckCircle, fields: [] },
];

// ── Helpers ───────────────────────────────────────────────────────────────

function productToWizardValues(p: Product): WizardFormValues {
  const num = (n: number | null | undefined) => (n == null || n === 0 ? "" : String(n));
  return {
    name: p.name,
    sku: p.sku,
    barcode: p.barcode ?? "",
    productTypeId: p.productTypeId ?? "",
    description: p.description ?? "",
    notes: p.notes ?? "",
    status: p.status,
    unitId: p.unitId,
    purchaseUnitId: p.purchaseUnitId ?? "",
    salesUnitId: p.salesUnitId ?? "",
    purchaseConversionFactor: p.purchaseConversionFactor ? String(p.purchaseConversionFactor) : "",
    salesConversionFactor: p.salesConversionFactor ? String(p.salesConversionFactor) : "",
    trackInventory: p.trackInventory ? "yes" : "no",
    warehouseId: p.warehouseId ?? "",
    openingStock: num(p.openingStock),
    reorderLevel: num(p.reorderLevel),
    safetyStock: num(p.safetyStock),
    minStock: num(p.minStock),
    maxStock: num(p.maxStock),
    costPrice: num(p.costPrice),
    sellingPrice: num(p.sellingPrice),
    standardCost: num(p.standardCost),
    taxCategory: p.taxCategory ?? "",
    hsnCode: p.hsnCode ?? "",
    gstPercentage: num(p.gstPercentage),
  };
}

// ── Props ─────────────────────────────────────────────────────────────────

interface ProductWizardProps {
  mode: "create" | "edit";
  productId?: string;
  defaultProduct?: Product;
  /** When set, this is an item-module wizard: no product-type picker; behaviour comes
   *  from ITEM_CATEGORY_CONFIG and `itemCategory` is sent on submit. */
  itemCategory?: ItemCategory;
  /** "wizard" (default) = stepped flow. "single-page" = all sections stacked on one
   *  scrollable page (used by Raw Materials). Same fields, state, and submit logic. */
  layout?: "wizard" | "single-page";
}

// ── Component ─────────────────────────────────────────────────────────────

export function ProductWizard({
  mode,
  productId,
  defaultProduct,
  itemCategory,
  layout = "wizard",
}: ProductWizardProps) {
  const router = useRouter();
  const itemCfg = itemCategory ? ITEM_CATEGORY_CONFIG[itemCategory] : null;
  const listPath = itemCategory ? itemBasePath(itemCategory) : "/dashboard/products";
  const [currentStep, setCurrentStep] = useState(0);
  const [image, setImage] = useState<File | string | null>(defaultProduct?.imageUrl ?? null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(
    defaultProduct?.specificationTemplateId ?? null,
  );
  const [specsData, setSpecsData] = useState<Record<string, string>>(
    defaultProduct?.specificationsData ?? {},
  );
  const [pendingAttachments, setPendingAttachments] = useState<{ file: File; type: string }[]>([]);
  const [existingAttachments, setExistingAttachments] = useState<ProductAttachmentItem[]>(
    defaultProduct?.attachments ?? [],
  );
  const [isRemovingExisting, setIsRemovingExisting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currency = useCurrencyFormat();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct(productId ?? "");
  const { data: idConfig } = useIdConfiguration("products");

  const { data: unitsData } = useUnits({
    page: 1,
    limit: 100,
    status: "active",
    sortby: "name",
    order: "asc",
  });
  const { data: productTypesData } = useProductTypes({
    page: 1,
    limit: 100,
    status: "active",
    sortby: "name",
    order: "asc",
  });
  const { data: warehouses = [] } = useWarehouseOptions();
  // Same params as Step2Specifications → shared React Query cache. Used to hide the
  // Specifications section entirely when no template applies to this module.
  const { data: specTemplatesPage } = useSpecificationTemplates({
    limit: 100,
    status: "active",
    itemCategory,
  });
  const hasSpecTemplates = (specTemplatesPage?.data.length ?? 0) > 0;
  const { data: selectedTemplate } = useSpecificationTemplate(selectedTemplateId ?? undefined);
  const specErrors = useMemo<Record<string, string>>(() => {
    const errs: Record<string, string> = {};
    for (const f of selectedTemplate?.fields ?? []) {
      if (f.dataType !== "number" && f.dataType !== "decimal") continue;
      const raw = specsData[f.fieldName];
      if (raw == null || raw === "") continue;
      const n = Number(raw);
      if (Number.isNaN(n)) {
        errs[f.fieldName] = "Must be a number";
      } else if (f.minValue != null && n < f.minValue) {
        errs[f.fieldName] = `Must be at least ${f.minValue}`;
      } else if (f.maxValue != null && n > f.maxValue) {
        errs[f.fieldName] = `Must be at most ${f.maxValue}`;
      }
    }
    return errs;
  }, [selectedTemplate, specsData]);

  const unitOptions = useMemo(
    () => (unitsData?.data ?? []).map((u) => ({ label: u.name, value: u.id })),
    [unitsData],
  );
  const defaultUnitId = useMemo(
    () => unitsData?.data.find((u) => u.isDefault)?.id ?? "",
    [unitsData],
  );
  const productTypeOptions = useMemo(
    () => (productTypesData?.data ?? []).map((t) => ({ label: t.name, value: t.id })),
    [productTypesData],
  );
  const warehouseOptions = useMemo(
    () => warehouses.map((w) => ({ label: w.name, value: w.id })),
    [warehouses],
  );

  const defaultValues: WizardFormValues = useMemo(
    () =>
      defaultProduct
        ? productToWizardValues(defaultProduct)
        : {
            name: "",
            sku: "",
            barcode: "",
            productTypeId: "",
            description: "",
            notes: "",
            status: "active",
            unitId: "",
            purchaseUnitId: "",
            salesUnitId: "",
            purchaseConversionFactor: "",
            salesConversionFactor: "",
            trackInventory: itemCfg && !itemCfg.trackInventoryDefault ? "no" : "yes",
            warehouseId: "",
            openingStock: "",
            reorderLevel: "",
            safetyStock: "",
            minStock: "",
            maxStock: "",
            costPrice: "",
            sellingPrice: "",
            standardCost: "",
            taxCategory: "",
            hsnCode: "",
            gstPercentage: "",
          },
    [],
  );

  const schema = useMemo(() => makeWizardSchema(itemCategory), [itemCategory]);
  const form = useForm<WizardFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  const {
    register,
    control,
    watch,
    setValue,
    getValues,
    formState: { errors },
  } = form;

  const autoUnitRef = useRef<string | null>(null);
  useEffect(() => {
    if (mode !== "create" || !defaultUnitId) return;
    const current = getValues("unitId");
    if (!current || current === autoUnitRef.current) {
      setValue("unitId", defaultUnitId);
      autoUnitRef.current = defaultUnitId;
    }
  }, [mode, defaultUnitId, getValues, setValue]);

  const isInventoryTracked = watch("trackInventory") === "yes";
  const selectedWarehouseId = watch("warehouseId");
  const selectedProductTypeId = watch("productTypeId");
  const selectedUnitId = watch("unitId");
  const selectedPurchaseUnitId = watch("purchaseUnitId");
  const selectedSalesUnitId = watch("salesUnitId");

  const selectedWarehouseName = useMemo(
    () => warehouses.find((w) => w.id === selectedWarehouseId)?.name,
    [warehouses, selectedWarehouseId],
  );
  const selectedProductTypeName = useMemo(
    () => productTypesData?.data.find((t) => t.id === selectedProductTypeId)?.name ?? null,
    [productTypesData, selectedProductTypeId],
  );

  // Behaviour config that drives which fields/steps show. For item modules it comes
  // from ITEM_CATEGORY_CONFIG; otherwise from the selected product type (falling back to
  // "show everything" for types with no saved config — backward compatible).
  const fieldConfig = useMemo<ProductTypeFieldConfig>(() => {
    if (itemCfg) {
      return {
        units: { inventory: true, purchase: itemCfg.units.purchase, sales: itemCfg.units.sales },
        pricing: itemCfg.pricing,
        showSupplierSection: false,
        requiresSpecificationTemplate: itemCfg.showSpecStep,
        allowedSpecificationTemplateIds: [],
        trackInventory: true, // toggle always shown; default set via defaultValues
      };
    }
    return (
      productTypesData?.data.find((t) => t.id === selectedProductTypeId)?.fieldConfig ??
      DEFAULT_PRODUCT_TYPE_FIELD_CONFIG
    );
  }, [itemCfg, productTypesData, selectedProductTypeId]);

  // On product-type change (create mode), default Track Inventory to the type's config.
  const trackInventoryTypeRef = useRef<string | null>(null);
  useEffect(() => {
    if (mode !== "create" || !selectedProductTypeId) return;
    if (trackInventoryTypeRef.current === selectedProductTypeId) return;
    trackInventoryTypeRef.current = selectedProductTypeId;
    setValue("trackInventory", fieldConfig.trackInventory ? "yes" : "no");
  }, [mode, selectedProductTypeId, fieldConfig, setValue]);

  // The Specifications step only exists when the product type requires a template.
  const steps = useMemo(
    () =>
      ALL_STEPS.filter(
        (s) => s.id !== "specifications" || fieldConfig.requiresSpecificationTemplate,
      ),
    [fieldConfig],
  );

  // Keep the active step in range when the step list changes.
  useEffect(() => {
    setCurrentStep((s) => Math.min(s, steps.length - 1));
  }, [steps.length]);

  const goToStep = (id: WizardStepId) => {
    const idx = steps.findIndex((s) => s.id === id);
    if (idx >= 0) setCurrentStep(idx);
  };
  const selectedUnitName = useMemo(
    () => unitsData?.data.find((u) => u.id === selectedUnitId)?.name ?? null,
    [unitsData, selectedUnitId],
  );

  const codePreview =
    mode === "create"
      ? itemCfg
        ? `Auto-generated (e.g. ${itemCfg.codePrefix}-000001)`
        : idConfig?.isEnabled
          ? idConfig.preview
          : "Auto-generated"
      : (defaultProduct?.code ?? "—");

  // Conversion factor input (item modules only): shown when the purchase/sales unit
  // differs from the inventory unit. Label: "1 {otherUnit} = X {inventoryUnit}".
  const conversion = useMemo(() => {
    if (!itemCfg?.conversion) return null;
    const otherUnitId =
      itemCfg.conversion === "purchase" ? selectedPurchaseUnitId : selectedSalesUnitId;
    if (!otherUnitId || otherUnitId === selectedUnitId) return null;
    const name = (id: string | undefined) =>
      unitsData?.data.find((u) => u.id === id)?.name ?? "unit";
    return {
      field: (itemCfg.conversion === "purchase"
        ? "purchaseConversionFactor"
        : "salesConversionFactor") as "purchaseConversionFactor" | "salesConversionFactor",
      label: `1 ${name(otherUnitId)} = X ${name(selectedUnitId)}`,
    };
  }, [itemCfg, selectedPurchaseUnitId, selectedSalesUnitId, selectedUnitId, unitsData]);

  // ── Step error tracking ──────────────────────────────────────────────────

  const stepHasError = (stepIndex: number) => {
    const fields = steps[stepIndex]?.fields ?? [];
    return fields.some((f) => errors[f]);
  };

  // ── Navigation ────────────────────────────────────────────────────────────

  const handleNext = async () => {
    const fields = steps[currentStep]?.fields ?? [];
    if (fields.length > 0) {
      const valid = await form.trigger(fields);
      if (!valid) return;
    }
    setCurrentStep((s) => Math.min(s + 1, steps.length - 1));
  };

  const handleBack = () => setCurrentStep((s) => Math.max(s - 1, 0));

  // ── Submit ────────────────────────────────────────────────────────────────

  const handleSubmit = async () => {
    const valid = await form.trigger();
    if (!valid) return;

    // Block on specification values outside the template's Min/Max bounds.
    if (Object.keys(specErrors).length > 0) {
      toast.error({
        title: "Invalid specification value",
        description: "Some specification values are outside the template's allowed range.",
      });
      if (layout !== "single-page") goToStep("specifications");
      return;
    }

    const values = getValues();
    setIsSubmitting(true);

    try {
      // 1. Build main FormData
      const fd = new FormData();
      fd.append("name", values.name.trim());
      fd.append("sku", values.sku.trim());
      if (values.barcode?.trim()) fd.append("barcode", values.barcode.trim());
      if (values.productTypeId) fd.append("productTypeId", values.productTypeId);
      if (itemCategory) fd.append("itemCategory", itemCategory);
      if (selectedTemplateId) fd.append("specificationTemplateId", selectedTemplateId);
      if (values.description?.trim()) fd.append("description", values.description.trim());
      fd.append("notes", values.notes?.trim() ?? "");
      fd.append("isActive", values.status === "active" ? "true" : "false");
      fd.append("unitId", values.unitId);
      if (values.purchaseUnitId) fd.append("purchaseUnitId", values.purchaseUnitId);
      if (values.salesUnitId) fd.append("salesUnitId", values.salesUnitId);
      fd.append("purchaseConversionFactor", values.purchaseConversionFactor || "1");
      fd.append("salesConversionFactor", values.salesConversionFactor || "1");
      fd.append("trackInventory", values.trackInventory === "yes" ? "true" : "false");
      if (values.trackInventory === "yes" && values.warehouseId)
        fd.append("warehouseId", values.warehouseId);
      fd.append("openingStock", values.openingStock || "0");
      fd.append("reorderLevel", values.reorderLevel || "0");
      fd.append("safetyStock", values.safetyStock || "0");
      fd.append("minStock", values.minStock || "0");
      fd.append("maxStock", values.maxStock || "0");
      fd.append("costPrice", values.costPrice || "0");
      fd.append("sellingPrice", values.sellingPrice || "0");
      fd.append("standardCost", values.standardCost || "0");
      if (values.taxCategory) fd.append("taxCategory", values.taxCategory);
      if (values.hsnCode) fd.append("hsnCode", values.hsnCode);
      fd.append("gstPercentage", values.gstPercentage || "0");
      if (image instanceof File) fd.append("image", image);
      else fd.append("imageUrl", typeof image === "string" ? image : "");

      // 2. Create / update main product
      let finalProductId = productId;
      if (mode === "create") {
        const created = await createProduct.mutateAsync(fd);
        finalProductId = created.id;
      } else {
        await updateProduct.mutateAsync(fd);
      }

      if (!finalProductId) throw new Error("Product ID missing after save");

      // 3. Save specifications
      if (Object.keys(specsData).length > 0) {
        await apiClient.put(`/products/${finalProductId}/specifications`, {
          specificationsData: specsData,
        });
      }

      // 4. Upload pending attachments
      for (const att of pendingAttachments) {
        const attFd = new FormData();
        attFd.append("file", att.file);
        attFd.append("type", att.type);
        await apiClient.postForm(`/products/${finalProductId}/attachments`, attFd);
      }

      toast.success({
        title: mode === "create" ? "Product Created" : "Product Updated",
        description:
          mode === "create" ? "The new product has been saved." : "Your changes have been saved.",
      });
      router.push(listPath);
    } catch (error) {
      toast.error({
        title: mode === "create" ? "Could Not Create Product" : "Could Not Update Product",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Attachment handlers ────────────────────────────────────────────────

  const handleAddAttachment = (file: File, type: string) => {
    setPendingAttachments((prev) => [...prev, { file, type }]);
  };

  const handleRemovePending = (index: number) => {
    setPendingAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRemoveExisting = async (attachmentId: string) => {
    setIsRemovingExisting(true);
    try {
      await apiClient.delete(`/products/${productId}/attachments/${attachmentId}`);
      setExistingAttachments((prev) => prev.filter((a) => a.id !== attachmentId));
    } catch {
      toast.error({ title: "Could not delete attachment", description: "Please try again." });
    } finally {
      setIsRemovingExisting(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────

  const stepProps = {
    control,
    register,
    errors,
  };

  // ── Section elements (shared by both layouts) ──────────────────────────────

  const generalSection = (
    <Step1General
      {...stepProps}
      codePreview={codePreview}
      image={image}
      onImageChange={setImage}
      productTypeOptions={productTypeOptions}
      hideProductType={!!itemCategory}
    />
  );
  const specSection = (
    <Step2Specifications
      selectedTemplateId={selectedTemplateId}
      onTemplateChange={setSelectedTemplateId}
      specsData={specsData}
      onChange={setSpecsData}
      allowedTemplateIds={fieldConfig.allowedSpecificationTemplateIds}
      required={fieldConfig.requiresSpecificationTemplate}
      itemCategory={itemCategory}
      specErrors={specErrors}
    />
  );
  const unitsSection = (
    <Step3UnitsInventory
      {...stepProps}
      unitOptions={unitOptions}
      warehouseOptions={warehouseOptions}
      isInventoryTracked={isInventoryTracked}
      selectedWarehouseName={selectedWarehouseName}
      showPurchaseUnit={fieldConfig.units.purchase}
      showSalesUnit={fieldConfig.units.sales}
      showTrackInventory={fieldConfig.trackInventory}
      conversion={conversion}
    />
  );
  const pricingSection = (
    <Step4Pricing
      {...stepProps}
      currency={currency}
      pricing={fieldConfig.pricing}
      showTax={itemCfg ? itemCfg.showTax : true}
    />
  );
  const attachmentsSection = (
    <Step6Attachments
      existingAttachments={existingAttachments}
      pendingAttachments={pendingAttachments}
      onAdd={handleAddAttachment}
      onRemovePending={handleRemovePending}
      onRemoveExisting={handleRemoveExisting}
      isRemovingExisting={isRemovingExisting}
    />
  );
  const notesSection = (
    <Card className="p-6">
      <h2 className="text-[15px] font-semibold text-slate-900">Notes</h2>
      <p className="mt-0.5 text-[13px] text-slate-500">
        Internal notes for your team. Not shown to customers.
      </p>
      <div className="mt-5">
        <Textarea
          label="Internal Notes"
          placeholder="Add any internal notes about this item"
          rows={4}
          error={errors.notes?.message}
          {...register("notes")}
        />
      </div>
    </Card>
  );

  // ── Single-page layout ─────────────────────────────────────────────────────
  // All sections stacked on one scrollable page with a sticky footer. Same fields
  // and submit logic; conditional visibility preserved (spec section hidden when no
  // template applies, conversion factor via `conversion`, stock fields via the toggle).
  if (layout === "single-page") {
    const noun = itemCategory ? ITEM_CATEGORY_LABELS[itemCategory] : "Product";
    const showSpecSection = fieldConfig.requiresSpecificationTemplate && hasSpecTemplates;
    return (
      <div className="flex flex-col gap-5">
        {generalSection}
        {showSpecSection && specSection}
        {unitsSection}
        {pricingSection}
        {attachmentsSection}
        {notesSection}

        <div className="flex items-center justify-end gap-3 rounded-xl border border-slate-200 bg-white px-6 py-4">
          <Button type="button" variant="outline" onClick={() => router.push(listPath)}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit} isLoading={isSubmitting}>
            {mode === "create" ? `Create ${noun}` : `Save ${noun}`}
          </Button>
        </div>
      </div>
    );
  }

  // ── Wizard layout (default) ────────────────────────────────────────────────

  return (
    <div className="flex flex-col">
      {/* Stepper */}
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 mb-5">
        <ol className="flex items-center overflow-x-auto">
          {steps.map((step, i) => {
            const Icon = step.icon;
            const isActive = i === currentStep;
            const isDone = i < currentStep;
            const hasError = stepHasError(i);
            return (
              <li key={i} className="flex items-center">
                <button
                  type="button"
                  onClick={() => isDone && setCurrentStep(i)}
                  disabled={!isDone}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-medium whitespace-nowrap transition-colors",
                    isActive && "text-brand-700 bg-brand-50",
                    isDone && !hasError && "text-slate-600 hover:bg-slate-50 cursor-pointer",
                    !isDone && !isActive && "text-slate-400 cursor-not-allowed",
                    hasError && "text-red-600",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                      isActive && "bg-brand-600 text-white",
                      isDone && !hasError && "bg-green-500 text-white",
                      !isDone && !isActive && "bg-slate-200 text-slate-500",
                      hasError && "bg-red-500 text-white",
                    )}
                  >
                    {isDone && !hasError ? <Check className="h-3 w-3" /> : i + 1}
                  </span>
                  <span className="hidden sm:inline">{step.label}</span>
                  <Icon className="h-3.5 w-3.5 sm:hidden" />
                </button>
                {i < steps.length - 1 && (
                  <div
                    className={cn(
                      "h-px w-4 shrink-0 mx-0.5",
                      isDone ? "bg-green-400" : "bg-slate-200",
                    )}
                  />
                )}
              </li>
            );
          })}
        </ol>
      </div>

      {/* Step content */}
      <div className="mb-5">
        {steps[currentStep]?.id === "general" && generalSection}
        {steps[currentStep]?.id === "specifications" && specSection}
        {steps[currentStep]?.id === "units" && unitsSection}
        {steps[currentStep]?.id === "pricing" && pricingSection}
        {steps[currentStep]?.id === "attachments" && attachmentsSection}
        {steps[currentStep]?.id === "review" && (
          <Step7Review
            values={getValues()}
            specsData={specsData}
            pendingAttachments={pendingAttachments}
            existingAttachments={existingAttachments}
            productTypeName={selectedProductTypeName}
            unitName={selectedUnitName}
            warehouseName={selectedWarehouseName ?? null}
            pricing={fieldConfig.pricing}
            showTax={itemCfg ? itemCfg.showTax : true}
            onNavigate={goToStep}
          />
        )}
      </div>

      {/* Footer */}
      <div className="rounded-xl border border-slate-200 bg-white px-6 py-4 flex items-center justify-between">
        <Button type="button" variant="outline" onClick={handleBack} disabled={currentStep === 0}>
          Previous
        </Button>
        <div className="flex items-center gap-3">
          <Button type="button" variant="outline" onClick={() => router.push(listPath)}>
            Cancel
          </Button>
          {currentStep < steps.length - 1 ? (
            <Button type="button" onClick={handleNext}>
              Next
            </Button>
          ) : (
            <Button type="button" onClick={handleSubmit} isLoading={isSubmitting}>
              {mode === "create" ? "Create Product" : "Update Product"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
