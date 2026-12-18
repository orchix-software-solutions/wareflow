"use client";

import { useRouter } from "next/navigation";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { OptionToggle } from "@/components/ui/option-toggle";
import { Button } from "@/components/ui/button";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { toast } from "@/lib/toast";
import { useCreateBom, useUpdateBom } from "@/hooks/bom";
import { useIdConfiguration } from "@/hooks/id-configurations";
import { useProducts } from "@/hooks/products/use-products";
import { useProductTypes } from "@/hooks/product-types";
import type { Bom, CreateBomPayload } from "@/types/bom";

const componentSchema = z.object({
  rawMaterialProductId: z.string().min(1, "Raw material is required"),
  quantity: z.coerce.number().positive("Quantity must be > 0"),
  unitId: z.string().min(1, "Unit is required"),
  unitName: z.string().optional(),
  wastePercentage: z.coerce.number().min(0).max(100).nullable().optional(),
  notes: z.string().max(500).nullable().optional(),
});

const bomFormSchema = z.object({
  finishedGoodProductId: z.string().min(1, "Finished Good is required"),
  version: z.string().min(1, "Version is required").max(50),
  description: z.string().max(2000).nullable().optional(),
  status: z.enum(["active", "inactive", "draft"]),
  components: z.array(componentSchema).min(1, "At least one component is required"),
});

type BomFormValues = z.infer<typeof bomFormSchema>;

interface BomFormProps {
  mode: "create" | "edit";
  bomId?: string;
  defaultValues?: Bom;
}

export function BomForm({ mode, bomId, defaultValues }: BomFormProps) {
  const router = useRouter();
  const createBom = useCreateBom();
  const updateBom = useUpdateBom(bomId ?? "");
  const { data: idConfig } = useIdConfiguration("bom");

  const { data: productTypesData } = useProductTypes({ limit: 200 });
  const allProductTypes = productTypesData?.data ?? [];
  const finishedGoodTypeId = allProductTypes.find(
    (pt) => pt.name.toLowerCase() === "finished good",
  )?.id;
  const rawMaterialTypeId = allProductTypes.find(
    (pt) => pt.name.toLowerCase() === "raw material",
  )?.id;

  const { data: finishedGoodProducts } = useProducts({
    limit: 500,
    status: "active",
    productTypeId: finishedGoodTypeId,
  });
  const { data: rawMaterialProducts } = useProducts({
    limit: 500,
    status: "active",
    productTypeId: rawMaterialTypeId,
  });

  const finishedGoodOptions =
    finishedGoodProducts?.data.map((p) => ({ label: p.name, value: p.id })) ?? [];
  const rawMaterialOptions =
    rawMaterialProducts?.data.map((p) => ({
      label: p.name,
      value: p.id,
      unitId: p.unitId,
      unitName: p.unitName,
    })) ?? [];

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<BomFormValues>({
    resolver: zodResolver(bomFormSchema),
    defaultValues: defaultValues
      ? {
          finishedGoodProductId: defaultValues.finishedGoodProductId,
          version: defaultValues.version,
          description: defaultValues.description ?? "",
          status: defaultValues.status,
          components: defaultValues.components.map((c) => ({
            rawMaterialProductId: c.rawMaterialProductId,
            quantity: c.quantity,
            unitId: c.unitId,
            unitName: c.unitName,
            wastePercentage: c.wastePercentage ?? null,
            notes: c.notes ?? null,
          })),
        }
      : {
          version: "1",
          status: "active",
          components: [{ rawMaterialProductId: "", quantity: 1, unitId: "", unitName: "" }],
        },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "components" });

  const onSubmit = async (values: BomFormValues) => {
    const payload: CreateBomPayload = {
      finishedGoodProductId: values.finishedGoodProductId,
      version: values.version,
      description: values.description?.trim() || null,
      status: values.status,
      components: values.components.map((c, i) => ({
        rawMaterialProductId: c.rawMaterialProductId,
        quantity: c.quantity,
        unitId: c.unitId,
        wastePercentage: c.wastePercentage ?? null,
        notes: c.notes?.trim() || null,
        sortOrder: i,
      })),
    };
    try {
      if (mode === "create") {
        await createBom.mutateAsync(payload);
        toast.success({
          title: "BOM Created",
          description: "The Bill of Materials has been saved.",
        });
      } else {
        await updateBom.mutateAsync(payload);
        toast.success({ title: "BOM Updated", description: "Your changes have been saved." });
      }
      router.push("/dashboard/manufacturing/bom");
    } catch (error) {
      toast.error({
        title: mode === "create" ? "Could Not Create BOM" : "Could Not Update BOM",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const componentsError =
    errors.components?.message ??
    (errors.components as { root?: { message?: string } })?.root?.message;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex max-w-4xl flex-col gap-5">
      {/* General Section */}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">General Information</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Define the BOM details and finished good.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {mode === "create" && idConfig?.isEnabled && (
            <div className="sm:col-span-2">
              <Input
                label="BOM Number"
                value={idConfig.preview}
                disabled
                hint="Auto-generated when the BOM is saved."
              />
            </div>
          )}

          <div className="sm:col-span-2">
            <Controller
              control={control}
              name="finishedGoodProductId"
              render={({ field }) => (
                <SearchableSelect
                  label="Finished Good"
                  placeholder="Select finished good product..."
                  options={finishedGoodOptions}
                  value={field.value}
                  onValueChange={field.onChange}
                  required
                  error={errors.finishedGoodProductId?.message}
                />
              )}
            />
          </div>

          <Input
            label="Version"
            placeholder="e.g. 1"
            required
            error={errors.version?.message}
            {...register("version")}
          />

          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <OptionToggle
                label="Status"
                options={[
                  { label: "Active", value: "active" },
                  { label: "Draft", value: "draft" },
                  { label: "Inactive", value: "inactive" },
                ]}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />

          <div className="sm:col-span-2">
            <Textarea
              label="Description"
              placeholder="Describe this BOM..."
              rows={3}
              error={errors.description?.message}
              {...register("description")}
            />
          </div>
        </div>
      </Card>

      {/* Components Section */}
      <Card className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900">Components</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Raw materials needed to produce this finished good.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() =>
              append({ rawMaterialProductId: "", quantity: 1, unitId: "", unitName: "" })
            }
          >
            Add Component
          </Button>
        </div>

        {componentsError && <p className="mt-2 text-[13px] text-red-600">{componentsError}</p>}

        <div className="mt-4 flex flex-col gap-4">
          {fields.map((field, index) => {
            const rowErrors = errors.components?.[index];
            return (
              <div
                key={field.id}
                className="grid grid-cols-[1fr_120px_160px_100px_1fr_40px] items-end gap-3 border-b border-slate-100 pb-4 last:border-0"
              >
                <Controller
                  control={control}
                  name={`components.${index}.rawMaterialProductId`}
                  render={({ field: f }) => (
                    <SearchableSelect
                      label={index === 0 ? "Raw Material" : undefined}
                      placeholder="Select raw material..."
                      options={rawMaterialOptions}
                      value={f.value}
                      onValueChange={(val) => {
                        f.onChange(val);
                        const product = rawMaterialProducts?.data.find((p) => p.id === val);
                        if (product) {
                          setValue(`components.${index}.unitId`, product.unitId);
                          setValue(`components.${index}.unitName`, product.unitName);
                        }
                      }}
                      error={rowErrors?.rawMaterialProductId?.message}
                    />
                  )}
                />

                <Input
                  label={index === 0 ? "Quantity" : undefined}
                  type="number"
                  min="0.001"
                  step="0.001"
                  placeholder="1"
                  error={rowErrors?.quantity?.message}
                  {...register(`components.${index}.quantity`)}
                />

                <Controller
                  control={control}
                  name={`components.${index}.unitName`}
                  render={({ field: f }) => (
                    <Input
                      label={index === 0 ? "Unit" : undefined}
                      value={f.value ?? ""}
                      disabled
                      placeholder="Auto-filled"
                    />
                  )}
                />

                <Input
                  label={index === 0 ? "Waste %" : undefined}
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  placeholder="0"
                  {...register(`components.${index}.wastePercentage`)}
                />

                <Input
                  label={index === 0 ? "Notes" : undefined}
                  placeholder="Optional notes"
                  {...register(`components.${index}.notes`)}
                />

                <div className={index === 0 ? "mb-1 flex items-end" : "flex items-end"}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => remove(index)}
                    disabled={fields.length === 1}
                    className="h-11 w-11 p-0 text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/dashboard/manufacturing/bom")}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          isLoading={isSubmitting || createBom.isPending || updateBom.isPending}
        >
          {mode === "create" ? "Save BOM" : "Update BOM"}
        </Button>
      </div>
    </form>
  );
}
