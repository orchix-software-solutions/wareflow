export type ProductTypeStatus = "active" | "inactive";

/** Drives which fields/steps the Add Product wizard shows for this type. */
export interface ProductTypeFieldConfig {
  units: { inventory: boolean; purchase: boolean; sales: boolean };
  pricing: { purchaseCost: boolean; sellingPrice: boolean; standardCost: boolean };
  showSupplierSection: boolean;
  requiresSpecificationTemplate: boolean;
  allowedSpecificationTemplateIds: string[];
  trackInventory: boolean;
}

/** Fallback used when a product type has no saved config (backward compatible: show everything). */
export const DEFAULT_PRODUCT_TYPE_FIELD_CONFIG: ProductTypeFieldConfig = {
  units: { inventory: true, purchase: true, sales: true },
  pricing: { purchaseCost: true, sellingPrice: true, standardCost: true },
  showSupplierSection: true,
  requiresSpecificationTemplate: false,
  allowedSpecificationTemplateIds: [],
  trackInventory: true,
};

export interface ProductType {
  id: string;
  code: string | null;
  name: string;
  description: string | null;
  status: ProductTypeStatus;
  fieldConfig: ProductTypeFieldConfig | null;
  productsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductTypeListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PaginatedProductTypes {
  data: ProductType[];
  meta: ProductTypeListMeta;
}

export interface ProductTypeListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: ProductTypeStatus;
  sortby?: string;
  order?: "asc" | "desc";
}

export interface CreateProductTypePayload {
  name: string;
  description?: string | null;
  isActive: boolean;
  fieldConfig?: ProductTypeFieldConfig | null;
}

export type UpdateProductTypePayload = Partial<CreateProductTypePayload>;
