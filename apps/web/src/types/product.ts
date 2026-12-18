export type ProductStatus = "active" | "inactive";

export type StockStatus = "in_stock" | "low_stock" | "out_of_stock";

/** The four item modules; stable discriminator on a product. */
export type ItemCategory = "raw_material" | "semi_finished_good" | "finished_good" | "consumable";

export const ITEM_CATEGORY_LABELS: Record<ItemCategory, string> = {
  raw_material: "Raw Material",
  semi_finished_good: "Semi-Finished Good",
  finished_good: "Finished Good",
  consumable: "Consumable",
};

export interface ProductSupplierItem {
  id: string;
  supplierId: string;
  supplierName: string;
  productCode: string | null;
  purchaseUnitId: string | null;
  purchaseUnitName: string | null;
  leadTimeDays: number;
  moq: number;
  isPreferred: boolean;
  defaultPrice: number;
  sortOrder: number;
}

export interface ProductAttachmentItem {
  id: string;
  type: string;
  url: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  sortOrder: number;
}

export interface Product {
  id: string;
  code: string | null;
  name: string;
  sku: string;
  barcode: string | null;
  imageUrl: string | null;
  description: string | null;
  notes: string | null;
  status: ProductStatus;

  unitId: string;
  unitName: string;
  productTypeId: string | null;
  productTypeName: string | null;
  itemCategory: ItemCategory | null;
  specificationTemplateId: string | null;
  purchaseConversionFactor: number;
  salesConversionFactor: number;

  trackInventory: boolean;
  warehouseId: string | null;
  warehouseName: string | null;
  availableStock: number;
  openingStock: number;
  reorderLevel: number;
  minStock: number;
  maxStock: number;

  costPrice: number;
  sellingPrice: number;
  mrp: number;
  taxRate: number;
  taxIncluded: boolean;

  defaultSupplier: string | null;
  defaultSupplierName: string | null;
  supplierSku: string | null;
  purchasePrice: number;

  weight: number | null;
  length: number | null;
  width: number | null;
  height: number | null;

  purchaseUnitId: string | null;
  purchaseUnitName: string | null;
  salesUnitId: string | null;
  salesUnitName: string | null;
  manufacturingUnitId: string | null;
  manufacturingUnitName: string | null;
  safetyStock: number;
  openingStockValue: number;
  averageCost: number;
  standardCost: number;
  hsnCode: string | null;
  gstPercentage: number;
  taxCategory: string | null;
  specificationsData: Record<string, string> | null;

  suppliers: ProductSupplierItem[];
  attachments: ProductAttachmentItem[];

  createdAt: string;
  updatedAt: string;
}

export interface ProductListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PaginatedProducts {
  data: Product[];
  meta: ProductListMeta;
}

export interface ProductListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: ProductStatus;
  warehouseId?: string;
  productTypeId?: string;
  /** One item module, or a CSV of modules (e.g. "raw_material,consumable" for the PO picker). */
  itemCategory?: string;
  sortby?: string;
  order?: "asc" | "desc";
}
