export interface ProductSupplierResponse {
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

export interface ProductAttachmentResponse {
  id: string;
  type: string;
  url: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  sortOrder: number;
}

export interface ProductResponse {
  id: string;
  code: string | null;
  name: string;
  sku: string;
  barcode: string | null;
  imageUrl: string | null;
  description: string | null;
  notes: string | null;
  status: "active" | "inactive";

  productTypeId: string | null;
  productTypeName: string | null;
  itemCategory: string | null;
  specificationTemplateId: string | null;
  purchaseConversionFactor: number;
  salesConversionFactor: number;

  unitId: string;
  unitName: string;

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

  suppliers: ProductSupplierResponse[];
  attachments: ProductAttachmentResponse[];

  createdAt: string;
  updatedAt: string;
}
