"use client";

import type { Control, UseFormRegister, FieldErrors } from "react-hook-form";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { CurrencyFormat } from "@/hooks/general";
import type { ProductTypeFieldConfig } from "@/types/product-type";
import type { WizardFormValues } from "../product-wizard";

const ALL_PRICING: ProductTypeFieldConfig["pricing"] = {
  purchaseCost: true,
  sellingPrice: true,
  standardCost: true,
};

interface Props {
  control: Control<WizardFormValues>;
  register: UseFormRegister<WizardFormValues>;
  errors: FieldErrors<WizardFormValues>;
  currency: CurrencyFormat;
  /** Which pricing fields to show (from the product type's config). Defaults to all. */
  pricing?: ProductTypeFieldConfig["pricing"];
  /** Show Tax Category / HSN Code / GST fields. */
  showTax?: boolean;
}

export function Step4Pricing({ register, currency, pricing = ALL_PRICING, showTax = true }: Props) {
  const left = currency.position === "before" ? currency.symbol : undefined;
  const right = currency.position === "after" ? currency.symbol : undefined;

  return (
    <Card className="p-6">
      <h2 className="text-[15px] font-semibold text-slate-900">Pricing</h2>
      <p className="mt-0.5 text-[13px] text-slate-500">
        Cost, selling price, tax, and GST details.
      </p>

      <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
        {pricing.purchaseCost && (
          <Input
            type="number"
            label="Purchase Cost"
            placeholder={currency.placeholder}
            step={currency.step}
            leftIcon={left}
            rightIcon={right}
            hint="Reference default to pre-fill future purchase orders."
            {...register("costPrice")}
          />
        )}
        {pricing.sellingPrice && (
          <Input
            type="number"
            label="Selling Price"
            placeholder={currency.placeholder}
            step={currency.step}
            leftIcon={left}
            rightIcon={right}
            {...register("sellingPrice")}
          />
        )}
        {pricing.standardCost && (
          <Input
            type="number"
            label="Standard Cost"
            placeholder={currency.placeholder}
            step={currency.step}
            leftIcon={left}
            rightIcon={right}
            {...register("standardCost")}
          />
        )}
        {showTax && (
          <>
            <Input
              label="Tax Category"
              placeholder="e.g. GST Exempt"
              {...register("taxCategory")}
            />
            <Input label="HSN Code" placeholder="e.g. 8517" {...register("hsnCode")} />
            <Input
              type="number"
              label="GST %"
              placeholder="0"
              step="0.01"
              {...register("gstPercentage")}
            />
          </>
        )}
      </div>
    </Card>
  );
}
