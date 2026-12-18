import type { Product, StockStatus } from "@/types/product";

/** Derives a product's stock status from its available stock and reorder level. */
export function getStockStatus(product: Product): StockStatus {
  if (!product.trackInventory) return "in_stock";
  if (product.availableStock <= 0) return "out_of_stock";
  if (product.availableStock <= product.reorderLevel) return "low_stock";
  return "in_stock";
}
