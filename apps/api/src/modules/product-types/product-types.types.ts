import type { ProductTypeFieldConfig } from "@wareflow/db";

/** A product classification (Raw Material, Finished Good, ...) as exposed to API consumers. */
export interface ProductTypeResponse {
  id: string;
  code: string | null;
  name: string;
  description: string | null;
  status: "active" | "inactive";
  fieldConfig: ProductTypeFieldConfig | null;
  productsCount: number;
  createdAt: string;
  updatedAt: string;
}
