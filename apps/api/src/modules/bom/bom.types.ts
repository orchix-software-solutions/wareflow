export type BomStatus = "active" | "inactive" | "draft";

export interface BomComponentResponse {
  id: string;
  bomId: string;
  rawMaterialProductId: string;
  rawMaterialProductName: string;
  quantity: number;
  unitId: string;
  unitName: string;
  wastePercentage: number | null;
  notes: string | null;
  sortOrder: number;
}

export interface BomResponse {
  id: string;
  bomNumber: string | null;
  finishedGoodProductId: string;
  finishedGoodProductName: string;
  finishedGoodProductType: string | null;
  version: string;
  description: string | null;
  status: BomStatus;
  componentCount: number;
  totalQuantity: number;
  components: BomComponentResponse[];
  createdAt: string;
  updatedAt: string;
}
