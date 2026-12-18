"use client";

import { useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useUnitsByCategory } from "@/hooks/specification-templates";
import { isUnitEligibleType } from "./field-editor-dialog";
import type { SpecificationTemplateField } from "@/types/specification-template";

interface SpecificationValueFieldProps {
  field: SpecificationTemplateField;
  value: string;
  onValueChange: (value: string) => void;
  /** Selected unit id; falls back to the field's default unit. */
  unitId?: string | null;
  onUnitChange?: (unitId: string | null) => void;
  disabled?: boolean;
}

/**
 * Renders a single specification field for data entry (e.g. Product Specifications).
 * Numeric fields with a unit category get a unit control beside the value:
 *   - "Allow unit change" on  → a unit dropdown (units in the field's category), defaulting to the default unit.
 *   - "Allow unit change" off → the default unit shown fixed and used automatically.
 * Reuses the existing units endpoint via `useUnitsByCategory`.
 */
export function SpecificationValueField({
  field,
  value,
  onValueChange,
  unitId,
  onUnitChange,
  disabled,
}: SpecificationValueFieldProps) {
  const showUnit = isUnitEligibleType(field.dataType) && Boolean(field.unitCategoryId);
  const { data: units = [] } = useUnitsByCategory(showUnit ? field.unitCategoryId : null);

  const effectiveUnitId = field.allowUnitChange
    ? (unitId ?? field.defaultUnitId)
    : field.defaultUnitId;
  const defaultUnit = useMemo(
    () => units.find((u) => u.id === field.defaultUnitId),
    [units, field.defaultUnitId],
  );
  const unitOptions = units.map((u) => ({ label: `${u.name} (${u.shortCode})`, value: u.id }));

  const renderInput = () => {
    switch (field.dataType) {
      case "boolean":
        return (
          <Switch
            checked={value === "true"}
            onChange={(checked) => onValueChange(String(checked))}
            disabled={disabled}
          />
        );
      case "dropdown":
        return (
          <Select
            options={(field.dropdownOptions ?? []).map((o) => ({ label: o, value: o }))}
            value={value}
            onValueChange={onValueChange}
            placeholder={field.placeholder || "Select"}
            disabled={disabled}
          />
        );
      case "date":
        return (
          <Input
            type="date"
            value={value}
            onChange={(e) => onValueChange(e.target.value)}
            disabled={disabled}
          />
        );
      case "number":
      case "decimal":
        return (
          <Input
            type="number"
            value={value}
            placeholder={field.placeholder ?? ""}
            onChange={(e) => onValueChange(e.target.value)}
            disabled={disabled}
          />
        );
      default:
        return (
          <Input
            value={value}
            placeholder={field.placeholder ?? ""}
            onChange={(e) => onValueChange(e.target.value)}
            disabled={disabled}
          />
        );
    }
  };

  return (
    <div>
      <label className="mb-1.5 block text-[13px] font-medium text-slate-900">
        {field.fieldName}
        {field.required && <span className="ml-0.5 text-red-500">*</span>}
      </label>
      <div className="flex items-start gap-2">
        <div className="flex-1">{renderInput()}</div>
        {showUnit &&
          (field.allowUnitChange ? (
            <div className="w-40 shrink-0">
              <Select
                options={unitOptions}
                value={effectiveUnitId ?? ""}
                onValueChange={(v) => onUnitChange?.(v)}
                placeholder="Unit"
                disabled={disabled}
              />
            </div>
          ) : (
            <div className="flex h-11 w-40 shrink-0 items-center rounded-[10px] border border-slate-200 bg-slate-50 px-3.5 text-[14px] text-slate-600">
              {defaultUnit ? defaultUnit.shortCode : "—"}
            </div>
          ))}
      </div>
    </div>
  );
}
