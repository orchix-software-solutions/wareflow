import type { SpecificationTemplateField } from "@/types/specification-template";
import type { SpecFieldDraft } from "./field-editor-dialog";

export { SpecificationTemplateForm } from "./specification-template-form";
export type { SpecificationTemplateFormValues } from "./specification-template-form";
export { FieldEditorDialog, DATA_TYPE_LABELS, DATA_TYPE_OPTIONS } from "./field-editor-dialog";
export type { SpecFieldDraft } from "./field-editor-dialog";
export { ImportSpecificationFieldsDialog } from "./import-specification-fields-dialog";
export { SpecificationValueField } from "./specification-value-field";
export { exportSpecificationFieldsCsv } from "./export-specification-fields";

/** Maps a saved template's fields to the editable draft shape used by the form. */
export function toFieldDrafts(fields: SpecificationTemplateField[]): SpecFieldDraft[] {
  return fields.map((f) => ({
    fieldName: f.fieldName,
    dataType: f.dataType,
    required: f.required,
    placeholder: f.placeholder ?? "",
    defaultValue: f.defaultValue ?? "",
    dropdownOptions: f.dropdownOptions ?? [],
    sortOrder: f.sortOrder,
    unitCategoryId: f.unitCategoryId,
    defaultUnitId: f.defaultUnitId,
    allowUnitChange: f.allowUnitChange,
    minValue: f.minValue != null ? String(f.minValue) : "",
    maxValue: f.maxValue != null ? String(f.maxValue) : "",
  }));
}
