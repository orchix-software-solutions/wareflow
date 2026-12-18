/** A unit of measurement as exposed to API consumers. */
export interface UnitResponse {
  id: string;
  code: string | null;
  name: string;
  shortCode: string;
  description: string | null;
  isDefault: boolean;
  status: "active" | "inactive";

  categoryId: string | null;
  categoryName: string | null;
  supportsConversion: boolean;
  isBaseUnit: boolean;
  baseUnitId: string | null;
  baseUnitName: string | null;
  baseUnitShortCode: string | null;
  conversionFactor: number;

  createdBy: string | null;
  createdByName: string | null;

  createdAt: string;
  updatedAt: string;
}
