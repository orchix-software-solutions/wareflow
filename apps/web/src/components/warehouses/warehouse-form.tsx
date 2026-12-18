"use client";

import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";
import { useCreateWarehouse, useUpdateWarehouse } from "@/hooks/warehouses";
import { useIdConfiguration } from "@/hooks/id-configurations";

const warehouseFormSchema = z.object({
  name: z.string().min(1, "Warehouse name is required").max(100, "Keep it under 100 characters"),
  contactPerson: z.string().max(100, "Keep it under 100 characters").optional(),
  email: z
    .string()
    .trim()
    .max(150, "Keep it under 150 characters")
    .optional()
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Enter a valid email address"),
  phone: z.string().max(30, "Keep it under 30 characters").optional(),
  status: z.enum(["active", "inactive"]),
  addressLine1: z
    .string()
    .min(1, "Address line 1 is required")
    .max(150, "Keep it under 150 characters"),
  addressLine2: z.string().max(150, "Keep it under 150 characters").optional(),
  city: z.string().min(1, "City is required").max(100, "Keep it under 100 characters"),
  state: z.string().min(1, "State / Province is required").max(100, "Keep it under 100 characters"),
  country: z.string().min(1, "Country is required").max(100, "Keep it under 100 characters"),
  postalCode: z.string().min(1, "Postal code is required").max(20, "Keep it under 20 characters"),
});

export type WarehouseFormValues = z.infer<typeof warehouseFormSchema>;

interface WarehouseFormProps {
  mode: "create" | "edit";
  warehouseId?: string;
  warehouseCode?: string;
  defaultValues?: Partial<WarehouseFormValues>;
}

export function WarehouseForm({
  mode,
  warehouseId,
  warehouseCode,
  defaultValues,
}: WarehouseFormProps) {
  const router = useRouter();
  const createWarehouse = useCreateWarehouse();
  const updateWarehouse = useUpdateWarehouse(warehouseId ?? "");
  const { data: idConfig } = useIdConfiguration("warehouses");

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<WarehouseFormValues>({
    resolver: zodResolver(warehouseFormSchema),
    defaultValues: {
      name: "",
      contactPerson: "",
      email: "",
      phone: "",
      status: "active",
      addressLine1: "",
      addressLine2: "",
      city: "",
      state: "",
      country: "",
      postalCode: "",
      ...defaultValues,
    },
  });

  const onSubmit = async (values: WarehouseFormValues) => {
    const payload = {
      name: values.name.trim(),
      contactPerson: values.contactPerson?.trim() || null,
      email: values.email?.trim() || null,
      phone: values.phone?.trim() || null,
      addressLine1: values.addressLine1.trim(),
      addressLine2: values.addressLine2?.trim() || null,
      city: values.city.trim(),
      state: values.state.trim(),
      country: values.country.trim(),
      postalCode: values.postalCode.trim(),
      isActive: values.status === "active",
    };

    try {
      if (mode === "create") {
        await createWarehouse.mutateAsync(payload);
      } else {
        await updateWarehouse.mutateAsync(payload);
      }
      toast.success({
        title: mode === "create" ? "Warehouse Created" : "Warehouse Updated",
        description:
          mode === "create" ? "The new warehouse has been saved." : "Your changes have been saved.",
      });
      router.push("/dashboard/warehouses");
    } catch (error) {
      toast.error({
        title: mode === "create" ? "Could Not Create Warehouse" : "Could Not Update Warehouse",
        description: error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const codePreview =
    mode === "create"
      ? idConfig?.isEnabled
        ? idConfig.preview
        : "WH-AUTO"
      : (warehouseCode ?? "—");

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex max-w-2xl flex-col gap-5">
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">General Information</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Core identity and contact details for this warehouse.
        </p>

        <div className="mt-5 flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Input
              label="Warehouse ID"
              value={codePreview}
              disabled
              hint={mode === "create" ? "Auto-generated" : undefined}
            />
            <Input
              label="Warehouse Name"
              placeholder="e.g. Main Warehouse"
              required
              error={errors.name?.message}
              {...register("name")}
            />
            <Input
              label="Contact Person"
              placeholder="e.g. Ravi Kumar"
              error={errors.contactPerson?.message}
              {...register("contactPerson")}
            />
            <Input
              type="email"
              label="Email"
              placeholder="e.g. warehouse@company.com"
              error={errors.email?.message}
              {...register("email")}
            />
            <Input
              type="tel"
              label="Phone"
              placeholder="e.g. +91 98765 43210"
              error={errors.phone?.message}
              {...register("phone")}
            />
          </div>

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

      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Address</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">Physical location of this warehouse.</p>

        <div className="mt-5 flex flex-col gap-5">
          <Input
            label="Address Line 1"
            placeholder="e.g. Plot 14, Industrial Area Phase 2"
            required
            error={errors.addressLine1?.message}
            {...register("addressLine1")}
          />
          <Input
            label="Address Line 2"
            placeholder="Optional"
            error={errors.addressLine2?.message}
            {...register("addressLine2")}
          />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Input
              label="City"
              placeholder="e.g. Bengaluru"
              required
              error={errors.city?.message}
              {...register("city")}
            />
            <Input
              label="State / Province"
              placeholder="e.g. Karnataka"
              required
              error={errors.state?.message}
              {...register("state")}
            />
            <Input
              label="Country"
              placeholder="e.g. India"
              required
              error={errors.country?.message}
              {...register("country")}
            />
            <Input
              label="Postal Code"
              placeholder="e.g. 560058"
              required
              error={errors.postalCode?.message}
              {...register("postalCode")}
            />
          </div>
        </div>
      </Card>

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/dashboard/warehouses")}
        >
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          Save Warehouse
        </Button>
      </div>
    </form>
  );
}
