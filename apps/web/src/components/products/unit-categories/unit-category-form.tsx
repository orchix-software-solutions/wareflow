"use client";

import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { OptionToggle } from "@/components/ui/option-toggle";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";
import { useCreateUnitCategory, useUpdateUnitCategory } from "@/hooks/unit-categories";
import { useIdConfiguration } from "@/hooks/id-configurations";
import type { CreateUnitCategoryPayload } from "@/types/unit-category";

const unitCategoryFormSchema = z.object({
  name: z.string().min(1, "Category name is required").max(100, "Keep it under 100 characters"),
  description: z.string().max(500, "Keep it under 500 characters").optional(),
  status: z.enum(["active", "inactive"]),
});

export type UnitCategoryFormValues = z.infer<typeof unitCategoryFormSchema>;

interface UnitCategoryFormProps {
  mode: "create" | "edit";
  categoryId?: string;
  categoryCode?: string | null;
  defaultValues?: Partial<UnitCategoryFormValues>;
}

function toPayload(values: UnitCategoryFormValues): CreateUnitCategoryPayload {
  return {
    name: values.name.trim(),
    description: values.description?.trim() || null,
    isActive: values.status === "active",
  };
}

/** Shared Create/Edit Unit Category form, wired to the unit-categories API. */
export function UnitCategoryForm({
  mode,
  categoryId,
  categoryCode,
  defaultValues,
}: UnitCategoryFormProps) {
  const router = useRouter();
  const createCategory = useCreateUnitCategory();
  const updateCategory = useUpdateUnitCategory(categoryId ?? "");
  const { data: idConfig } = useIdConfiguration("unit_categories");

  const codePreview =
    mode === "create" ? (idConfig?.isEnabled ? idConfig.preview : null) : (categoryCode ?? null);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<UnitCategoryFormValues>({
    resolver: zodResolver(unitCategoryFormSchema),
    defaultValues: {
      name: "",
      description: "",
      status: "active",
      ...defaultValues,
    },
  });

  const onSubmit = async (values: UnitCategoryFormValues) => {
    const payload = toPayload(values);
    try {
      if (mode === "create") {
        await createCategory.mutateAsync(payload);
        toast.success({
          title: "Category Created",
          description: "The new unit category has been saved.",
        });
      } else {
        await updateCategory.mutateAsync(payload);
        toast.success({ title: "Category Updated", description: "Your changes have been saved." });
      }
      router.push("/dashboard/products/unit-categories");
    } catch (error) {
      toast.error({
        title: mode === "create" ? "Could Not Create Category" : "Could Not Update Category",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex max-w-2xl flex-col gap-5">
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Unit Category Information</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Group units that convert into one another, e.g. Length, Weight, Quantity.
        </p>

        <div className="mt-5 flex flex-col gap-5">
          {codePreview && (
            <Input
              label="Category ID"
              value={codePreview}
              disabled
              hint={
                mode === "create"
                  ? "Auto-generated when the category is saved."
                  : "Auto-generated identifier."
              }
            />
          )}

          <Input
            label="Category Name"
            placeholder="e.g. Length"
            required
            error={errors.name?.message}
            {...register("name")}
          />

          <Textarea
            label="Description"
            placeholder="Briefly describe this category"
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

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/dashboard/products/unit-categories")}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          isLoading={isSubmitting || createCategory.isPending || updateCategory.isPending}
        >
          {mode === "create" ? "Save Category" : "Update Category"}
        </Button>
      </div>
    </form>
  );
}
