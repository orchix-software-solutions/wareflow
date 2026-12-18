"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/common/responsive-dialog";
import { useUnitCategories } from "@/hooks/unit-categories";
import { useUnitsByCategory } from "@/hooks/specification-templates";
import type { SpecificationFieldDataType } from "@/types/specification-template";

/** Field data types that can carry a unit category (number/decimal). */
export function isUnitEligibleType(dataType: SpecificationFieldDataType): boolean {
  return dataType === "number" || dataType === "decimal";
}

/** Sentinel Select value representing "no selection" (Radix Select cannot use ""). */
const NONE_VALUE = "__none__";

export interface SpecFieldDraft {
  fieldName: string;
  dataType: SpecificationFieldDataType;
  required: boolean;
  placeholder: string;
  defaultValue: string;
  dropdownOptions: string[];
  sortOrder: number;
  /** Unit integration + numeric bounds (numeric fields only). IDs only — never unit names. */
  unitCategoryId: string | null;
  defaultUnitId: string | null;
  allowUnitChange: boolean;
  /** Kept as strings for the text inputs; "" means unset. */
  minValue: string;
  maxValue: string;
}

export const DATA_TYPE_OPTIONS: { label: string; value: SpecificationFieldDataType }[] = [
  { label: "Text", value: "text" },
  { label: "Number", value: "number" },
  { label: "Decimal", value: "decimal" },
  { label: "Dropdown", value: "dropdown" },
  { label: "Boolean", value: "boolean" },
  { label: "Date", value: "date" },
];

export const DATA_TYPE_LABELS: Record<SpecificationFieldDataType, string> = {
  text: "Text",
  number: "Number",
  decimal: "Decimal",
  dropdown: "Dropdown",
  boolean: "Boolean",
  date: "Date",
};

function emptyDraft(sortOrder: number): SpecFieldDraft {
  return {
    fieldName: "",
    dataType: "text",
    required: false,
    placeholder: "",
    defaultValue: "",
    dropdownOptions: [],
    sortOrder,
    unitCategoryId: null,
    defaultUnitId: null,
    allowUnitChange: true,
    minValue: "",
    maxValue: "",
  };
}

interface FieldEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The field being edited, or null when adding a new one. */
  initialField: SpecFieldDraft | null;
  /** Sort order to seed a brand-new field with. */
  nextSortOrder: number;
  onSave: (field: SpecFieldDraft) => void;
}

export function FieldEditorDialog({
  open,
  onOpenChange,
  initialField,
  nextSortOrder,
  onSave,
}: FieldEditorDialogProps) {
  const [draft, setDraft] = useState<SpecFieldDraft>(emptyDraft(nextSortOrder));
  const [errors, setErrors] = useState<{
    fieldName?: string;
    dropdownOptions?: string;
    minValue?: string;
    maxValue?: string;
  }>({});

  // Reseed local state each time the dialog opens.
  useEffect(() => {
    if (open) {
      setDraft(initialField ?? emptyDraft(nextSortOrder));
      setErrors({});
    }
  }, [open, initialField, nextSortOrder]);

  const isDropdown = draft.dataType === "dropdown";
  const isNumeric = isUnitEligibleType(draft.dataType);

  const { data: categoriesPage } = useUnitCategories({
    limit: 100,
    status: "active",
    sortby: "name",
    order: "asc",
  });
  const categories = categoriesPage?.data ?? [];
  const { data: units = [] } = useUnitsByCategory(draft.unitCategoryId);

  const categoryOptions = [
    { label: "None", value: NONE_VALUE },
    ...categories.map((c) => ({ label: c.name, value: c.id })),
  ];
  const unitOptions = [
    { label: "None", value: NONE_VALUE },
    ...units.map((u) => ({ label: `${u.name} (${u.shortCode})`, value: u.id })),
  ];

  const setField = <K extends keyof SpecFieldDraft>(key: K, value: SpecFieldDraft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleDataTypeChange = (value: SpecificationFieldDataType) => {
    setDraft((prev) => {
      const numeric = isUnitEligibleType(value);
      return {
        ...prev,
        dataType: value,
        // Clear unit config when the field is no longer numeric.
        unitCategoryId: numeric ? prev.unitCategoryId : null,
        defaultUnitId: numeric ? prev.defaultUnitId : null,
      };
    });
  };

  const handleCategoryChange = (value: string) => {
    const categoryId = value === NONE_VALUE ? null : value;
    // Reset the default unit whenever the category changes.
    setDraft((prev) => ({ ...prev, unitCategoryId: categoryId, defaultUnitId: null }));
  };

  const addOption = () =>
    setDraft((prev) => ({ ...prev, dropdownOptions: [...prev.dropdownOptions, ""] }));

  const updateOption = (index: number, value: string) =>
    setDraft((prev) => ({
      ...prev,
      dropdownOptions: prev.dropdownOptions.map((o, i) => (i === index ? value : o)),
    }));

  const removeOption = (index: number) =>
    setDraft((prev) => ({
      ...prev,
      dropdownOptions: prev.dropdownOptions.filter((_, i) => i !== index),
    }));

  const handleSave = () => {
    const nextErrors: typeof errors = {};
    if (!draft.fieldName.trim()) {
      nextErrors.fieldName = "Field name is required";
    }
    const cleanedOptions = draft.dropdownOptions.map((o) => o.trim()).filter(Boolean);
    if (isDropdown && cleanedOptions.length === 0) {
      nextErrors.dropdownOptions = "Add at least one option";
    }

    const min = draft.minValue.trim() === "" ? null : Number(draft.minValue);
    const max = draft.maxValue.trim() === "" ? null : Number(draft.maxValue);
    if (isNumeric) {
      if (min !== null && Number.isNaN(min)) nextErrors.minValue = "Enter a valid number";
      if (max !== null && Number.isNaN(max)) nextErrors.maxValue = "Enter a valid number";
      if (min !== null && max !== null && !Number.isNaN(min) && !Number.isNaN(max) && max < min) {
        nextErrors.maxValue = "Max must be ≥ min";
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSave({
      ...draft,
      fieldName: draft.fieldName.trim(),
      placeholder: draft.placeholder.trim(),
      defaultValue: draft.defaultValue.trim(),
      dropdownOptions: isDropdown ? cleanedOptions : [],
      // Numeric bounds only apply to numeric fields.
      minValue: isNumeric ? draft.minValue.trim() : "",
      maxValue: isNumeric ? draft.maxValue.trim() : "",
    });
    onOpenChange(false);
  };

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={initialField ? "Edit Field" : "Add Field"}
      description="Define a specification field for this template."
      footer={
        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSave}>
            {initialField ? "Update Field" : "Add Field"}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Input
            label="Field Name"
            placeholder="e.g. Color"
            required
            value={draft.fieldName}
            error={errors.fieldName}
            onChange={(e) => setField("fieldName", e.target.value)}
          />
          <Select
            label="Data Type"
            required
            options={DATA_TYPE_OPTIONS}
            value={draft.dataType}
            onValueChange={(value) => handleDataTypeChange(value as SpecificationFieldDataType)}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Input
            label="Placeholder"
            placeholder="Shown as hint text"
            value={draft.placeholder}
            onChange={(e) => setField("placeholder", e.target.value)}
          />
          <Input
            label="Default Value"
            placeholder="Optional default"
            value={draft.defaultValue}
            onChange={(e) => setField("defaultValue", e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Input
            label="Sort Order"
            type="number"
            min={0}
            value={String(draft.sortOrder)}
            onChange={(e) => setField("sortOrder", Number(e.target.value) || 0)}
          />
          <div className="flex items-end pb-2">
            <Switch
              checked={draft.required}
              onChange={(checked) => setField("required", checked)}
              label="Required field"
            />
          </div>
        </div>

        {isNumeric && (
          <div className="rounded-lg border border-slate-200 p-4">
            <h3 className="text-[13px] font-semibold text-slate-900">Numeric Configuration</h3>
            <p className="text-[12px] text-slate-500">
              Optional bounds and unit handling. Only number fields support these.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Min Value"
                type="number"
                placeholder="No minimum"
                value={draft.minValue}
                error={errors.minValue}
                onChange={(e) => setField("minValue", e.target.value)}
              />
              <Input
                label="Max Value"
                type="number"
                placeholder="No maximum"
                value={draft.maxValue}
                error={errors.maxValue}
                onChange={(e) => setField("maxValue", e.target.value)}
              />
            </div>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Unit Category"
                placeholder="None"
                options={categoryOptions}
                value={draft.unitCategoryId ?? NONE_VALUE}
                onValueChange={handleCategoryChange}
              />
              <Select
                label="Default Unit"
                placeholder={draft.unitCategoryId ? "Select unit" : "Select a category first"}
                options={unitOptions}
                value={draft.defaultUnitId ?? NONE_VALUE}
                disabled={!draft.unitCategoryId}
                onValueChange={(value) =>
                  setField("defaultUnitId", value === NONE_VALUE ? null : value)
                }
              />
            </div>
            <div className="mt-4">
              <Switch
                checked={draft.allowUnitChange}
                onChange={(checked) => setField("allowUnitChange", checked)}
                label="Allow unit change"
                hint="When off, the default unit is always used and cannot be changed while filling specifications."
              />
            </div>
          </div>
        )}

        {isDropdown && (
          <div className="rounded-lg border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[13px] font-semibold text-slate-900">Dropdown Options</h3>
                <p className="text-[12px] text-slate-500">The choices available for this field.</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={addOption}
              >
                Add Option
              </Button>
            </div>

            {draft.dropdownOptions.length === 0 ? (
              <p className="mt-3 text-[13px] text-slate-400">
                No options yet. Add your first option.
              </p>
            ) : (
              <div className="mt-3 flex flex-col gap-2">
                {draft.dropdownOptions.map((option, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <Input
                      placeholder={`Option ${index + 1}`}
                      value={option}
                      onChange={(e) => updateOption(index, e.target.value)}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Delete option"
                      onClick={() => removeOption(index)}
                    >
                      <Trash2 className="h-4 w-4 text-slate-500" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {errors.dropdownOptions && (
              <p className="mt-2 text-[12px] text-red-500">{errors.dropdownOptions}</p>
            )}
          </div>
        )}
      </div>
    </ResponsiveDialog>
  );
}
