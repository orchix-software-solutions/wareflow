"use client";

import { useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { OptionToggle } from "@/components/ui/option-toggle";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";
import { useCreateUnit, useUpdateUnit } from "@/hooks/units";
import { useUnitCategories } from "@/hooks/unit-categories";
import { useUnits } from "@/hooks/units";
import { useIdConfiguration } from "@/hooks/id-configurations";
import type { CreateUnitPayload } from "@/types/unit";

const unitFormSchema = z
  .object({
    name: z.string().min(1, "Unit name is required").max(100, "Keep it under 100 characters"),
    shortCode: z.string().min(1, "Short code is required").max(20, "Keep it under 20 characters"),
    categoryId: z.string().min(1, "Category is required"),
    description: z.string().max(500, "Keep it under 500 characters").optional(),
    isDefault: z.boolean(),
    status: z.enum(["active", "inactive"]),
    supportsConversion: z.boolean(),
    isBaseUnit: z.boolean(),
    baseUnitId: z.string().optional(),
    conversionFactor: z.string().optional(),
  })
  .superRefine((values, ctx) => {
    if (!values.supportsConversion || values.isBaseUnit) return;

    if (!values.baseUnitId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Base unit is required",
        path: ["baseUnitId"],
      });
    }
    const factor = Number(values.conversionFactor);
    if (!values.conversionFactor || !(factor > 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Conversion factor must be greater than zero",
        path: ["conversionFactor"],
      });
    }
  });

export type UnitFormValues = z.infer<typeof unitFormSchema>;

interface UnitFormProps {
  mode: "create" | "edit";
  unitId?: string;
  defaultValues?: Partial<UnitFormValues>;
}

function toPayload(values: UnitFormValues): CreateUnitPayload {
  const isBaseUnit = values.supportsConversion && values.isBaseUnit;
  const isConvertibleNonBase = values.supportsConversion && !values.isBaseUnit;

  return {
    name: values.name.trim(),
    shortCode: values.shortCode.trim(),
    description: values.description?.trim() || null,
    isDefault: values.isDefault,
    isActive: values.status === "active",
    categoryId: values.categoryId,
    supportsConversion: values.supportsConversion,
    isBaseUnit,
    baseUnitId: isConvertibleNonBase ? (values.baseUnitId ?? null) : null,
    conversionFactor: isConvertibleNonBase ? Number(values.conversionFactor) : 1,
  };
}

/** Shared Create/Edit Unit form, wired to the units API. */
export function UnitForm({ mode, unitId, defaultValues }: UnitFormProps) {
  const router = useRouter();
  const createUnit = useCreateUnit();
  const updateUnit = useUpdateUnit(unitId ?? "");
  const { data: idConfig } = useIdConfiguration("units");

  const { data: categoriesData } = useUnitCategories({
    page: 1,
    limit: 100,
    status: "active",
    sortby: "name",
    order: "asc",
  });
  const categoryOptions = useMemo(
    () => (categoriesData?.data ?? []).map((c) => ({ label: c.name, value: c.id })),
    [categoriesData],
  );

  const {
    register,
    control,
    watch,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<UnitFormValues>({
    resolver: zodResolver(unitFormSchema),
    defaultValues: {
      name: "",
      shortCode: "",
      categoryId: "",
      description: "",
      isDefault: false,
      status: "active",
      supportsConversion: false,
      isBaseUnit: false,
      baseUnitId: "",
      conversionFactor: "",
      ...defaultValues,
    },
  });

  const selectedCategoryId = watch("categoryId");
  const supportsConversion = watch("supportsConversion");
  const isBaseUnit = watch("isBaseUnit");
  const baseUnitId = watch("baseUnitId");
  const conversionFactor = watch("conversionFactor");
  const unitName = watch("name");

  const { data: unitsInCategoryData } = useUnits({
    page: 1,
    limit: 100,
    status: "active",
    categoryId: selectedCategoryId || undefined,
  });
  const unitsInCategory = useMemo(
    () => (unitsInCategoryData?.data ?? []).filter((u) => u.id !== unitId),
    [unitsInCategoryData, unitId],
  );
  const baseUnitOptions = useMemo(
    () =>
      unitsInCategory
        .filter((u) => u.isBaseUnit)
        .map((u) => ({ label: `${u.name} (${u.shortCode})`, value: u.id })),
    [unitsInCategory],
  );
  const selectedBaseUnit = useMemo(
    () => unitsInCategory.find((u) => u.id === baseUnitId),
    [unitsInCategory, baseUnitId],
  );

  const previousCategoryRef = useRef<string | undefined>(defaultValues?.categoryId);
  useEffect(() => {
    if (previousCategoryRef.current === undefined) {
      previousCategoryRef.current = selectedCategoryId;
      return;
    }
    if (selectedCategoryId !== previousCategoryRef.current) {
      setValue("baseUnitId", "");
      previousCategoryRef.current = selectedCategoryId;
    }
  }, [selectedCategoryId, setValue]);

  const conversionPreview = (() => {
    if (!supportsConversion || !unitName) return null;
    if (isBaseUnit) return `"${unitName}" is the base unit for this category.`;
    if (!selectedBaseUnit || !conversionFactor || !(Number(conversionFactor) > 0)) return null;
    return `1 ${unitName} = ${conversionFactor} ${selectedBaseUnit.name}`;
  })();

  const onSubmit = async (values: UnitFormValues) => {
    const payload = toPayload(values);
    try {
      if (mode === "create") {
        await createUnit.mutateAsync(payload);
        toast.success({ title: "Unit Created", description: "The new unit has been saved." });
      } else {
        await updateUnit.mutateAsync(payload);
        toast.success({ title: "Unit Updated", description: "Your changes have been saved." });
      }
      router.push("/dashboard/products/units");
    } catch (error) {
      toast.error({
        title: mode === "create" ? "Could Not Create Unit" : "Could Not Update Unit",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="mx-auto flex w-full max-w-2xl flex-col gap-5"
    >
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Unit Information</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Define the unit of measurement for your products.
        </p>

        <div className="mt-5 flex flex-col gap-5">
          {mode === "create" && idConfig?.isEnabled && (
            <Input
              label="Unit ID"
              value={idConfig.preview}
              disabled
              hint="Auto-generated when the unit is saved."
            />
          )}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Input
              label="Unit Name"
              placeholder="e.g. Kilogram"
              required
              error={errors.name?.message}
              {...register("name")}
            />
            <Input
              label="Short Code"
              placeholder="e.g. KG"
              required
              error={errors.shortCode?.message}
              {...register("shortCode")}
            />
          </div>

          <div>
            <Controller
              control={control}
              name="categoryId"
              render={({ field }) => (
                <SearchableSelect
                  label="Category"
                  required
                  options={categoryOptions}
                  value={field.value}
                  onValueChange={field.onChange}
                  placeholder="Select category"
                  searchPlaceholder="Search categories..."
                  error={errors.categoryId?.message}
                />
              )}
            />
            <Link
              href="/dashboard/products/unit-categories"
              className="mt-1.5 inline-block text-[12px] font-medium text-brand-600 hover:text-brand-700"
            >
              Manage categories
            </Link>
          </div>

          <Textarea
            label="Description"
            placeholder="Briefly describe this unit of measurement"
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

          <Controller
            control={control}
            name="isDefault"
            render={({ field }) => (
              <Checkbox
                checked={field.value}
                onChange={field.onChange}
                label="Set as default unit"
                hint="Only one unit can be the default. Setting this will remove the default flag from the current default unit."
              />
            )}
          />
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Conversion</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Let this unit convert automatically to and from other units in its category.
        </p>

        <div className="mt-5 flex flex-col gap-5">
          <Controller
            control={control}
            name="supportsConversion"
            render={({ field }) => (
              <Switch
                checked={field.value}
                onChange={field.onChange}
                label={field.value ? "Supports Conversion" : "Does Not Support Conversion"}
              />
            )}
          />

          {supportsConversion && (
            <>
              <Controller
                control={control}
                name="isBaseUnit"
                render={({ field }) => (
                  <Checkbox
                    checked={field.value}
                    onChange={field.onChange}
                    label="Is Base Unit"
                    hint="The anchor unit for this category. All other units in the category convert through it."
                  />
                )}
              />

              {!isBaseUnit && (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <Controller
                    control={control}
                    name="baseUnitId"
                    render={({ field }) => (
                      <SearchableSelect
                        label="Base Unit"
                        required
                        options={baseUnitOptions}
                        value={field.value ?? ""}
                        onValueChange={field.onChange}
                        placeholder={
                          selectedCategoryId ? "Select base unit" : "Select a category first"
                        }
                        searchPlaceholder="Search units..."
                        error={errors.baseUnitId?.message}
                        disabled={!selectedCategoryId}
                        hint={
                          selectedCategoryId && baseUnitOptions.length === 0
                            ? "This category has no base unit configured yet."
                            : undefined
                        }
                      />
                    )}
                  />
                  <Input
                    label="Conversion Factor"
                    type="number"
                    step="0.000001"
                    placeholder="e.g. 1000"
                    required
                    error={errors.conversionFactor?.message}
                    {...register("conversionFactor")}
                  />
                </div>
              )}

              {conversionPreview && (
                <div className="rounded-lg bg-brand-50 px-4 py-3 text-[13px] font-medium text-brand-700">
                  {conversionPreview}
                </div>
              )}
            </>
          )}
        </div>
      </Card>

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/dashboard/products/units")}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          isLoading={isSubmitting || createUnit.isPending || updateUnit.isPending}
        >
          {mode === "create" ? "Save Unit" : "Update Unit"}
        </Button>
      </div>
    </form>
  );
}
