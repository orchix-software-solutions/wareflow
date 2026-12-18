"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { OptionToggle } from "@/components/ui/option-toggle";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { MultiSelect } from "@/components/ui/multi-select";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";
import { useCreateProductType, useUpdateProductType } from "@/hooks/product-types";
import { useSpecificationTemplates } from "@/hooks/specification-templates";
import { useIdConfiguration } from "@/hooks/id-configurations";
import {
  type CreateProductTypePayload,
  type ProductTypeFieldConfig,
  DEFAULT_PRODUCT_TYPE_FIELD_CONFIG,
} from "@/types/product-type";

const productTypeFormSchema = z.object({
  name: z.string().min(1, "Product type name is required").max(100, "Keep it under 100 characters"),
  description: z.string().max(500, "Keep it under 500 characters").optional(),
  status: z.enum(["active", "inactive"]),
});

export type ProductTypeFormValues = z.infer<typeof productTypeFormSchema>;

interface ProductTypeFormProps {
  mode: "create" | "edit";
  productTypeId?: string;
  productTypeCode?: string | null;
  defaultValues?: Partial<ProductTypeFormValues>;
  defaultFieldConfig?: ProductTypeFieldConfig | null;
}

/** Shared Create/Edit Product Type form, wired to the product-types API. */
export function ProductTypeForm({
  mode,
  productTypeId,
  productTypeCode,
  defaultValues,
  defaultFieldConfig,
}: ProductTypeFormProps) {
  const router = useRouter();
  const createProductType = useCreateProductType();
  const updateProductType = useUpdateProductType(productTypeId ?? "");
  const { data: idConfig } = useIdConfiguration("product_types");

  const [config, setConfig] = useState<ProductTypeFieldConfig>(
    defaultFieldConfig ?? DEFAULT_PRODUCT_TYPE_FIELD_CONFIG,
  );

  const { data: templatesPage } = useSpecificationTemplates({
    page: 1,
    limit: 100,
    status: "active",
    sortby: "name",
    order: "asc",
  });
  const templateOptions = useMemo(
    () => (templatesPage?.data ?? []).map((t) => ({ label: t.name, value: t.id })),
    [templatesPage],
  );

  const setUnit = (key: keyof ProductTypeFieldConfig["units"], val: boolean) =>
    setConfig((c) => ({ ...c, units: { ...c.units, [key]: val } }));
  const setPricing = (key: keyof ProductTypeFieldConfig["pricing"], val: boolean) =>
    setConfig((c) => ({ ...c, pricing: { ...c.pricing, [key]: val } }));

  const codePreview =
    mode === "create" ? (idConfig?.isEnabled ? idConfig.preview : null) : (productTypeCode ?? null);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProductTypeFormValues>({
    resolver: zodResolver(productTypeFormSchema),
    defaultValues: {
      name: "",
      description: "",
      status: "active",
      ...defaultValues,
    },
  });

  const onSubmit = async (values: ProductTypeFormValues) => {
    const payload: CreateProductTypePayload = {
      name: values.name.trim(),
      description: values.description?.trim() || null,
      isActive: values.status === "active",
      // Inventory unit is mandatory for every type.
      fieldConfig: { ...config, units: { ...config.units, inventory: true } },
    };
    try {
      if (mode === "create") {
        await createProductType.mutateAsync(payload);
        toast.success({
          title: "Product Type Created",
          description: "The new product type has been saved.",
        });
      } else {
        await updateProductType.mutateAsync(payload);
        toast.success({
          title: "Product Type Updated",
          description: "Your changes have been saved.",
        });
      }
      router.push("/dashboard/products/product-types");
    } catch (error) {
      toast.error({
        title:
          mode === "create" ? "Could Not Create Product Type" : "Could Not Update Product Type",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex max-w-2xl flex-col gap-5">
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Product Type Information</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Define a classification for your products.
        </p>

        <div className="mt-5 flex flex-col gap-5">
          {codePreview && (
            <Input
              label="Product Type ID"
              value={codePreview}
              disabled
              hint={
                mode === "create"
                  ? "Auto-generated when the product type is saved."
                  : "Auto-generated identifier."
              }
            />
          )}

          <Input
            label="Name"
            placeholder="e.g. Raw Material"
            required
            error={errors.name?.message}
            {...register("name")}
          />

          <Textarea
            label="Description"
            placeholder="Briefly describe this product type"
            rows={3}
            error={errors.description?.message}
            {...register("description")}
          />

          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <OptionToggle
                label="Status"
                options={[
                  { label: "Active", value: "active" },
                  { label: "Inactive", value: "inactive" },
                ]}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Behavior Configuration</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Controls which fields appear on the Add Product wizard when this type is selected.
        </p>

        <div className="mt-5 flex flex-col gap-6">
          <section className="flex flex-col gap-3">
            <h3 className="text-[13px] font-semibold text-slate-900">Applicable Units</h3>
            <Checkbox
              checked
              disabled
              onChange={() => {}}
              label="Inventory Unit"
              hint="Always enabled — mandatory for every product type."
            />
            <Checkbox
              checked={config.units.purchase}
              onChange={(v) => setUnit("purchase", v)}
              label="Purchase Unit"
            />
            <Checkbox
              checked={config.units.sales}
              onChange={(v) => setUnit("sales", v)}
              label="Sales Unit"
            />
          </section>

          <section className="flex flex-col gap-3 border-t border-slate-100 pt-5">
            <h3 className="text-[13px] font-semibold text-slate-900">Pricing Fields</h3>
            <Checkbox
              checked={config.pricing.purchaseCost}
              onChange={(v) => setPricing("purchaseCost", v)}
              label="Purchase Cost"
            />
            <Checkbox
              checked={config.pricing.sellingPrice}
              onChange={(v) => setPricing("sellingPrice", v)}
              label="Selling Price"
            />
            <Checkbox
              checked={config.pricing.standardCost}
              onChange={(v) => setPricing("standardCost", v)}
              label="Standard Cost"
            />
          </section>

          <section className="border-t border-slate-100 pt-5">
            <h3 className="mb-3 text-[13px] font-semibold text-slate-900">Supplier Section</h3>
            <Switch
              checked={config.showSupplierSection}
              onChange={(v) => setConfig((c) => ({ ...c, showSupplierSection: v }))}
              label="Show Supplier Section"
              hint="When on, the wizard's Supplier step (supplier, code, lead time, MOQ, preferred) is shown."
            />
          </section>

          <section className="flex flex-col gap-3 border-t border-slate-100 pt-5">
            <h3 className="text-[13px] font-semibold text-slate-900">Specification Template</h3>
            <Switch
              checked={config.requiresSpecificationTemplate}
              onChange={(v) => setConfig((c) => ({ ...c, requiresSpecificationTemplate: v }))}
              label="Requires Specification Template"
              hint="When on, users must pick a specification template in the wizard's Specifications step."
            />
            {config.requiresSpecificationTemplate && (
              <MultiSelect
                label="Allowed Specification Templates"
                placeholder="All templates allowed"
                options={templateOptions}
                value={config.allowedSpecificationTemplateIds}
                onChange={(ids) =>
                  setConfig((c) => ({ ...c, allowedSpecificationTemplateIds: ids }))
                }
                hint="Leave empty to allow any template. Otherwise users can only pick from these."
              />
            )}
          </section>

          <section className="border-t border-slate-100 pt-5">
            <h3 className="mb-3 text-[13px] font-semibold text-slate-900">Track Inventory</h3>
            <Switch
              checked={config.trackInventory}
              onChange={(v) => setConfig((c) => ({ ...c, trackInventory: v }))}
              label="Track Inventory"
              hint="When on, Min/Max Stock, Reorder Level and Safety Stock appear in the Units & Inventory step."
            />
          </section>
        </div>
      </Card>

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/dashboard/products/product-types")}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          isLoading={isSubmitting || createProductType.isPending || updateProductType.isPending}
        >
          {mode === "create" ? "Save Product Type" : "Update Product Type"}
        </Button>
      </div>
    </form>
  );
}
