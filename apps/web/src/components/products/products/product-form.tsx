"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Info, ClipboardList, Tag, Truck, Ruler, type LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Switch } from "@/components/ui/switch";
import { FileUpload } from "@/components/ui/file-upload/file-upload";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { useUnits } from "@/hooks/units";
import { useProductTypes } from "@/hooks/product-types";
import { useWarehouseOptions } from "@/hooks/warehouses";
import { useSuppliers } from "@/hooks/suppliers";
import { useCurrencyFormat } from "@/hooks/general";
import { useIdConfiguration } from "@/hooks/id-configurations";
import { useCreateProduct, useUpdateProduct } from "@/hooks/products";
import type { Product } from "@/types/product";

const productFormSchema = z
  .object({
    name: z.string().min(1, "Product name is required").max(150, "Keep it under 150 characters"),
    sku: z.string().min(1, "SKU is required").max(60, "Keep it under 60 characters"),
    barcode: z.string().max(100, "Keep it under 100 characters").optional(),
    unitId: z.string().min(1, "Unit is required"),
    productTypeId: z.string().min(1, "Product Type is required"),
    description: z.string().max(1000, "Keep it under 1000 characters").optional(),
    status: z.enum(["active", "inactive"]),
    trackInventory: z.enum(["yes", "no"]),
    warehouseId: z.string().optional(),
    openingStock: z.string().optional(),
    reorderLevel: z.string().optional(),
    minStock: z.string().optional(),
    maxStock: z.string().optional(),
    costPrice: z.string().optional(),
    sellingPrice: z.string().optional(),
    mrp: z.string().optional(),
    taxIncluded: z.enum(["yes", "no"]),
    defaultSupplier: z.string().optional(),
    supplierSku: z.string().optional(),
    purchasePrice: z.string().optional(),
    weight: z.string().optional(),
    length: z.string().optional(),
    width: z.string().optional(),
    height: z.string().optional(),
  })
  .superRefine((values, ctx) => {
    if (values.trackInventory === "yes" && !values.warehouseId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Warehouse is required",
        path: ["warehouseId"],
      });
    }
  });

export type ProductFormValues = z.infer<typeof productFormSchema>;

type SectionId = "general" | "inventory" | "pricing" | "supplier" | "dimensions";

const SECTIONS: { id: SectionId; label: string; icon: LucideIcon }[] = [
  { id: "general", label: "General", icon: Info },
  { id: "inventory", label: "Inventory", icon: ClipboardList },
  { id: "pricing", label: "Pricing", icon: Tag },
  { id: "supplier", label: "Supplier", icon: Truck },
  { id: "dimensions", label: "Dimensions", icon: Ruler },
];

const SECTION_FIELDS: Record<SectionId, (keyof ProductFormValues)[]> = {
  general: ["name", "sku", "barcode", "unitId", "productTypeId", "description", "status"],
  inventory: ["warehouseId", "openingStock", "reorderLevel", "minStock", "maxStock"],
  pricing: ["costPrice", "sellingPrice", "mrp"],
  supplier: ["defaultSupplier", "supplierSku", "purchasePrice"],
  dimensions: ["weight", "length", "width", "height"],
};

export function productToFormValues(product: Product): ProductFormValues {
  const num = (n: number | null) => (n === null ? "" : String(n));
  return {
    name: product.name,
    sku: product.sku,
    barcode: product.barcode ?? "",
    unitId: product.unitId,
    productTypeId: product.productTypeId ?? "",
    description: product.description ?? "",
    status: product.status,
    trackInventory: product.trackInventory ? "yes" : "no",
    warehouseId: product.warehouseId ?? "",
    openingStock: num(product.openingStock),
    reorderLevel: num(product.reorderLevel),
    minStock: num(product.minStock),
    maxStock: num(product.maxStock),
    costPrice: num(product.costPrice),
    sellingPrice: num(product.sellingPrice),
    mrp: num(product.mrp),
    taxIncluded: product.taxIncluded ? "yes" : "no",
    defaultSupplier: product.defaultSupplier ?? "",
    supplierSku: product.supplierSku ?? "",
    purchasePrice: num(product.purchasePrice),
    weight: num(product.weight),
    length: num(product.length),
    width: num(product.width),
    height: num(product.height),
  };
}

/** Builds the multipart payload the products API expects. */
function toFormData(values: ProductFormValues, image: File | string | null): FormData {
  const fd = new FormData();
  fd.append("name", values.name.trim());
  fd.append("sku", values.sku.trim());
  if (values.barcode?.trim()) fd.append("barcode", values.barcode.trim());
  fd.append("unitId", values.unitId);
  fd.append("productTypeId", values.productTypeId);
  if (values.description?.trim()) fd.append("description", values.description.trim());
  fd.append("isActive", values.status === "active" ? "true" : "false");

  fd.append("trackInventory", values.trackInventory === "yes" ? "true" : "false");
  if (values.trackInventory === "yes" && values.warehouseId) {
    fd.append("warehouseId", values.warehouseId);
  }
  fd.append("openingStock", values.openingStock || "0");
  fd.append("reorderLevel", values.reorderLevel || "0");
  fd.append("minStock", values.minStock || "0");
  fd.append("maxStock", values.maxStock || "0");

  fd.append("costPrice", values.costPrice || "0");
  fd.append("sellingPrice", values.sellingPrice || "0");
  fd.append("mrp", values.mrp || "0");
  fd.append("taxIncluded", values.taxIncluded === "yes" ? "true" : "false");

  if (values.defaultSupplier) fd.append("defaultSupplier", values.defaultSupplier);
  if (values.supplierSku?.trim()) fd.append("supplierSku", values.supplierSku.trim());
  fd.append("purchasePrice", values.purchasePrice || "0");

  if (values.weight) fd.append("weight", values.weight);
  if (values.length) fd.append("length", values.length);
  if (values.width) fd.append("width", values.width);
  if (values.height) fd.append("height", values.height);

  if (image instanceof File) {
    fd.append("image", image);
  } else {
    // Existing URL string (keep) or null (clear).
    fd.append("imageUrl", typeof image === "string" ? image : "");
  }
  return fd;
}

interface ProductFormProps {
  mode: "create" | "edit";
  productId?: string;
  productCode?: string | null;
  defaultValues?: Partial<ProductFormValues>;
  defaultImage?: string | null;
}

export function ProductForm({
  mode,
  productId,
  productCode,
  defaultValues,
  defaultImage = null,
}: ProductFormProps) {
  const router = useRouter();
  const [activeSection, setActiveSection] = useState<SectionId>("general");
  const [image, setImage] = useState<File | string | null>(defaultImage);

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
  const { data: suppliersData } = useSuppliers({
    page: 1,
    limit: 100,
    status: "active",
    sortby: "name",
    order: "asc",
  });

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
  const supplierOptions = useMemo(
    () => (suppliersData?.data ?? []).map((s) => ({ label: s.name, value: s.id })),
    [suppliersData],
  );

  const {
    register,
    control,
    watch,
    setValue,
    getValues,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: "",
      sku: "",
      barcode: "",
      unitId: "",
      productTypeId: "",
      description: "",
      status: "active",
      trackInventory: "yes",
      warehouseId: "",
      openingStock: "",
      reorderLevel: "",
      minStock: "",
      maxStock: "",
      costPrice: "",
      sellingPrice: "",
      mrp: "",
      taxIncluded: "no",
      defaultSupplier: "",
      supplierSku: "",
      purchasePrice: "",
      weight: "",
      length: "",
      width: "",
      height: "",
      ...defaultValues,
    },
  });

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
  const selectedWarehouseName = useMemo(
    () => warehouses.find((w) => w.id === selectedWarehouseId)?.name,
    [warehouses, selectedWarehouseId],
  );

  const codePreview =
    mode === "create"
      ? idConfig?.isEnabled
        ? idConfig.preview
        : "Auto-generated"
      : (productCode ?? "—");

  const sectionHasError = (id: SectionId) => SECTION_FIELDS[id].some((f) => errors[f]);

  const onValid = async (values: ProductFormValues) => {
    const formData = toFormData(values, image);
    try {
      if (mode === "create") {
        await createProduct.mutateAsync(formData);
        toast.success({ title: "Product Created", description: "The new product has been saved." });
      } else {
        await updateProduct.mutateAsync(formData);
        toast.success({ title: "Product Updated", description: "Your changes have been saved." });
      }
      router.push("/dashboard/products");
    } catch (error) {
      toast.error({
        title: mode === "create" ? "Could Not Create Product" : "Could Not Update Product",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const onInvalid = () => {
    const firstBad = SECTIONS.find((s) => sectionHasError(s.id));
    if (firstBad) setActiveSection(firstBad.id);
  };

  return (
    <form onSubmit={handleSubmit(onValid, onInvalid)} className="flex flex-col gap-5">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        <nav className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 lg:sticky lg:top-4 lg:w-56 lg:shrink-0 lg:flex-col lg:overflow-visible lg:p-2">
          {SECTIONS.map((section) => {
            const Icon = section.icon;
            const isActive = activeSection === section.id;
            const hasError = sectionHasError(section.id);
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => setActiveSection(section.id)}
                className={cn(
                  "flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors",
                  isActive
                    ? "bg-brand-50 text-brand-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap">{section.label}</span>
                {hasError && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-red-500" />}
              </button>
            );
          })}
        </nav>

        <div className="min-w-0 flex-1">
          <Card className={cn("p-6", activeSection !== "general" && "hidden")}>
            <h2 className="text-[15px] font-semibold text-slate-900">General</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Core product identity, classification, and status.
            </p>

            <div className="mt-5 flex flex-col gap-5">
              <FileUpload
                label="Product Image"
                accept="image/*"
                value={image}
                onChange={setImage}
                hint="PNG or JPG, up to 5MB. A single image is allowed."
              />

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Input label="Product Code" value={codePreview} disabled hint="Auto-generated" />
                <Input
                  label="Product Name"
                  placeholder="e.g. iPhone 15 Pro"
                  required
                  error={errors.name?.message}
                  {...register("name")}
                />
                <Input
                  label="SKU"
                  placeholder="e.g. APL-IP15P-256"
                  required
                  error={errors.sku?.message}
                  {...register("sku")}
                />
                <Input
                  label="Barcode"
                  placeholder="e.g. 8901234500011"
                  error={errors.barcode?.message}
                  {...register("barcode")}
                />
                <Controller
                  control={control}
                  name="unitId"
                  render={({ field }) => (
                    <SearchableSelect
                      label="Unit"
                      required
                      options={unitOptions}
                      value={field.value}
                      onValueChange={(v) => {
                        field.onChange(v);
                        autoUnitRef.current = null;
                      }}
                      placeholder="Select unit"
                      searchPlaceholder="Search units..."
                      error={errors.unitId?.message}
                    />
                  )}
                />
                <Controller
                  control={control}
                  name="productTypeId"
                  render={({ field }) => (
                    <SearchableSelect
                      label="Product Type"
                      required
                      options={productTypeOptions}
                      value={field.value}
                      onValueChange={field.onChange}
                      placeholder="Select product type"
                      searchPlaceholder="Search product types..."
                      error={errors.productTypeId?.message}
                    />
                  )}
                />
              </div>

              <Textarea
                label="Description"
                placeholder="Briefly describe this product"
                rows={3}
                error={errors.description?.message}
                {...register("description")}
              />

              <Controller
                control={control}
                name="status"
                render={({ field }) => {
                  const isActive = field.value === "active";
                  return (
                    <div>
                      <label className="mb-1.5 block text-[13px] font-medium text-slate-900">
                        Status
                      </label>
                      <Switch
                        checked={isActive}
                        onChange={(checked) => field.onChange(checked ? "active" : "inactive")}
                        label={isActive ? "Active" : "Inactive"}
                      />
                    </div>
                  );
                }}
              />
            </div>
          </Card>

          <Card className={cn("p-6", activeSection !== "inventory" && "hidden")}>
            <h2 className="text-[15px] font-semibold text-slate-900">Inventory</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Stock tracking and reorder thresholds.
            </p>

            <div className="mt-5 flex flex-col gap-5">
              <Controller
                control={control}
                name="trackInventory"
                render={({ field }) => {
                  const isTracked = field.value === "yes";
                  return (
                    <div>
                      <label className="mb-1.5 block text-[13px] font-medium text-slate-900">
                        Track Inventory
                      </label>
                      <Switch
                        checked={isTracked}
                        onChange={(checked) => field.onChange(checked ? "yes" : "no")}
                        label={isTracked ? "Yes" : "No"}
                      />
                    </div>
                  );
                }}
              />
              {isInventoryTracked && (
                <>
                  <Controller
                    control={control}
                    name="warehouseId"
                    render={({ field }) => (
                      <SearchableSelect
                        label="Warehouse"
                        required
                        options={warehouseOptions}
                        value={field.value ?? ""}
                        onValueChange={field.onChange}
                        placeholder="Select warehouse"
                        searchPlaceholder="Search warehouses..."
                        error={errors.warehouseId?.message}
                      />
                    )}
                  />
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <Input
                      type="number"
                      label="Opening Stock"
                      placeholder="0"
                      hint={
                        selectedWarehouseName
                          ? `Assigned to ${selectedWarehouseName}.`
                          : "Select a warehouse first."
                      }
                      {...register("openingStock")}
                    />
                    <Input
                      type="number"
                      label="Reorder Level"
                      placeholder="0"
                      {...register("reorderLevel")}
                    />
                    <Input
                      type="number"
                      label="Minimum Stock"
                      placeholder="0"
                      {...register("minStock")}
                    />
                    <Input
                      type="number"
                      label="Maximum Stock"
                      placeholder="0"
                      {...register("maxStock")}
                    />
                  </div>
                </>
              )}
            </div>
          </Card>

          <Card className={cn("p-6", activeSection !== "pricing" && "hidden")}>
            <h2 className="text-[15px] font-semibold text-slate-900">Pricing</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">Cost, selling price, and MRP.</p>

            <div className="mt-5 flex flex-col gap-5">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Input
                  type="number"
                  label="Cost Price"
                  placeholder={currency.placeholder}
                  step={currency.step}
                  leftIcon={currency.position === "before" ? currency.symbol : undefined}
                  rightIcon={currency.position === "after" ? currency.symbol : undefined}
                  {...register("costPrice")}
                />
                <Input
                  type="number"
                  label="Selling Price"
                  placeholder={currency.placeholder}
                  step={currency.step}
                  leftIcon={currency.position === "before" ? currency.symbol : undefined}
                  rightIcon={currency.position === "after" ? currency.symbol : undefined}
                  {...register("sellingPrice")}
                />
                <Input
                  type="number"
                  label="MRP"
                  placeholder={currency.placeholder}
                  step={currency.step}
                  leftIcon={currency.position === "before" ? currency.symbol : undefined}
                  rightIcon={currency.position === "after" ? currency.symbol : undefined}
                  {...register("mrp")}
                />
              </div>
              <Controller
                control={control}
                name="taxIncluded"
                render={({ field }) => {
                  const isIncluded = field.value === "yes";
                  return (
                    <div>
                      <label className="mb-1.5 block text-[13px] font-medium text-slate-900">
                        Tax Included
                      </label>
                      <Switch
                        checked={isIncluded}
                        onChange={(checked) => field.onChange(checked ? "yes" : "no")}
                        label={isIncluded ? "Yes" : "No"}
                      />
                    </div>
                  );
                }}
              />
            </div>
          </Card>

          <Card className={cn("p-6", activeSection !== "supplier" && "hidden")}>
            <h2 className="text-[15px] font-semibold text-slate-900">Supplier</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Default sourcing details for purchasing.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Controller
                control={control}
                name="defaultSupplier"
                render={({ field }) => (
                  <SearchableSelect
                    label="Default Supplier"
                    options={supplierOptions}
                    value={field.value ?? ""}
                    onValueChange={field.onChange}
                    placeholder="Select supplier"
                    searchPlaceholder="Search suppliers..."
                  />
                )}
              />
              <Input
                label="Supplier SKU"
                placeholder="e.g. SUP-12345"
                {...register("supplierSku")}
              />
              <Input
                type="number"
                label="Purchase Price"
                placeholder={currency.placeholder}
                step={currency.step}
                leftIcon={currency.position === "before" ? currency.symbol : undefined}
                rightIcon={currency.position === "after" ? currency.symbol : undefined}
                {...register("purchasePrice")}
              />
            </div>
          </Card>

          <Card className={cn("p-6", activeSection !== "dimensions" && "hidden")}>
            <h2 className="text-[15px] font-semibold text-slate-900">Dimensions</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Physical measurements used for shipping and storage.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Input type="number" label="Weight (kg)" placeholder="0.00" {...register("weight")} />
              <Input type="number" label="Length (cm)" placeholder="0.00" {...register("length")} />
              <Input type="number" label="Width (cm)" placeholder="0.00" {...register("width")} />
              <Input type="number" label="Height (cm)" placeholder="0.00" {...register("height")} />
            </div>
          </Card>
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.push("/dashboard/products")}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          Save Product
        </Button>
      </div>
    </form>
  );
}
