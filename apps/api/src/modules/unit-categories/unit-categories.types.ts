/** A unit category (Length, Weight, Quantity, ...) as exposed to API consumers. */
export interface UnitCategoryResponse {
  id: string;
  code: string | null;
  name: string;
  description: string | null;
  status: "active" | "inactive";
  unitsCount: number;
  createdAt: string;
  updatedAt: string;
}
