"use client";

import type { Control, UseFormRegister, FieldErrors } from "react-hook-form";
import { Controller } from "react-hook-form";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Switch } from "@/components/ui/switch";
import type { WizardFormValues } from "../product-wizard";

interface Props {
  control: Control<WizardFormValues>;
  register: UseFormRegister<WizardFormValues>;
  errors: FieldErrors<WizardFormValues>;
  unitOptions: { label: string; value: string }[];
  warehouseOptions: { label: string; value: string }[];
  isInventoryTracked: boolean;
  selectedWarehouseName?: string;
  /** From the product type's config; default to showing all. */
  showPurchaseUnit?: boolean;
  showSalesUnit?: boolean;
  showTrackInventory?: boolean;
  /** Item modules: conversion factor input when purchase/sales unit differs from inventory unit. */
  conversion?: {
    field: "purchaseConversionFactor" | "salesConversionFactor";
    label: string;
  } | null;
}

export function Step3UnitsInventory({
  control,
  register,
  errors,
  unitOptions,
  warehouseOptions,
  isInventoryTracked,
  selectedWarehouseName,
  showPurchaseUnit = true,
  showSalesUnit = true,
  showTrackInventory = true,
  conversion = null,
}: Props) {
  return (
    <Card className="p-6">
      <h2 className="text-[15px] font-semibold text-slate-900">Units &amp; Inventory</h2>
      <p className="mt-0.5 text-[13px] text-slate-500">
        Unit roles, warehouse assignment, and stock levels.
      </p>

      <div className="mt-5 flex flex-col gap-6">
        <div>
          <h3 className="mb-3 text-[13px] font-semibold text-slate-700">Unit Roles</h3>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Controller
              control={control}
              name="unitId"
              render={({ field }) => (
                <SearchableSelect
                  label="Inventory Unit"
                  required
                  options={unitOptions}
                  value={field.value}
                  onValueChange={field.onChange}
                  placeholder="Select unit"
                  searchPlaceholder="Search units..."
                  error={errors.unitId?.message}
                />
              )}
            />
            {showPurchaseUnit && (
              <Controller
                control={control}
                name="purchaseUnitId"
                render={({ field }) => (
                  <SearchableSelect
                    label="Purchase Unit"
                    options={unitOptions}
                    value={field.value ?? ""}
                    onValueChange={field.onChange}
                    placeholder="Same as inventory unit"
                    searchPlaceholder="Search units..."
                  />
                )}
              />
            )}
            {showSalesUnit && (
              <Controller
                control={control}
                name="salesUnitId"
                render={({ field }) => (
                  <SearchableSelect
                    label="Sales Unit"
                    options={unitOptions}
                    value={field.value ?? ""}
                    onValueChange={field.onChange}
                    placeholder="Same as inventory unit"
                    searchPlaceholder="Search units..."
                  />
                )}
              />
            )}
          </div>
          {conversion && (
            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Input
                type="number"
                label="Conversion Factor"
                required
                placeholder="1"
                step="any"
                hint={conversion.label}
                error={errors[conversion.field]?.message}
                {...register(conversion.field)}
              />
            </div>
          )}
        </div>

        {showTrackInventory && (
          <div>
            <h3 className="mb-3 text-[13px] font-semibold text-slate-700">Stock Tracking</h3>
            <div className="flex flex-col gap-5">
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
                        selectedWarehouseName ? `Assigned to ${selectedWarehouseName}.` : undefined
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
                      label="Safety Stock"
                      placeholder="0"
                      {...register("safetyStock")}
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
          </div>
        )}
      </div>
    </Card>
  );
}
