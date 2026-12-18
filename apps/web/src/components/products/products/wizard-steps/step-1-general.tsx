"use client";

import type { Control, UseFormRegister, FieldErrors } from "react-hook-form";
import { Controller } from "react-hook-form";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Switch } from "@/components/ui/switch";
import { FileUpload } from "@/components/ui/file-upload/file-upload";
import type { WizardFormValues } from "../product-wizard";

interface Props {
  control: Control<WizardFormValues>;
  register: UseFormRegister<WizardFormValues>;
  errors: FieldErrors<WizardFormValues>;
  codePreview: string;
  image: File | string | null;
  onImageChange: (v: File | string | null) => void;
  productTypeOptions: { label: string; value: string }[];
  /** Item modules preset the category, so the product-type picker is hidden. */
  hideProductType?: boolean;
}

export function Step1General({
  control,
  register,
  errors,
  codePreview,
  image,
  onImageChange,
  productTypeOptions,
  hideProductType = false,
}: Props) {
  return (
    <Card className="p-6">
      <h2 className="text-[15px] font-semibold text-slate-900">General Information</h2>
      <p className="mt-0.5 text-[13px] text-slate-500">
        Core product identity, classification, and status.
      </p>

      <div className="mt-5 flex flex-col gap-5">
        <FileUpload
          label="Product Image"
          accept="image/*"
          value={image}
          onChange={onImageChange}
          hint="PNG or JPG, up to 5MB."
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Input label="Product Code" value={codePreview} disabled hint="Auto-generated" />
          <Input
            label="Product Name"
            placeholder="e.g. Corrugated Box 12×10×8 in"
            required
            error={errors.name?.message}
            {...register("name")}
          />
          <Input
            label="SKU"
            placeholder="e.g. PKG-CB-121008"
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
          {!hideProductType && (
            <Controller
              control={control}
              name="productTypeId"
              render={({ field }) => (
                <SearchableSelect
                  label="Product Type"
                  required
                  options={productTypeOptions}
                  value={field.value ?? ""}
                  onValueChange={field.onChange}
                  placeholder="Select product type"
                  searchPlaceholder="Search product types..."
                  error={errors.productTypeId?.message}
                />
              )}
            />
          )}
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
  );
}
