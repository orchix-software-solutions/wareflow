import type { ItemCategory } from "@/types/product";

/**
 * Per-module behaviour for the four item categories. The product wizard reads this
 * (by its preset itemCategory) instead of the product-type fieldConfig.
 */
export interface ItemCategoryConfig {
  /** Show the Specifications step (templates filtered to this itemCategory). */
  showSpecStep: boolean;
  /** Extra unit roles beyond the always-present inventory unit. */
  units: { purchase: boolean; sales: boolean };
  /** Which conversion factor to collect when that unit differs from the inventory unit. */
  conversion: "purchase" | "sales" | null;
  /** Default state of the Track Inventory toggle (the toggle itself is always shown). */
  trackInventoryDefault: boolean;
  /** Which cost/price fields to show. */
  pricing: { purchaseCost: boolean; sellingPrice: boolean; standardCost: boolean };
  /** Show Tax Category / HSN Code / GST fields. */
  showTax: boolean;
  /** Human ID prefix (code is auto-generated server-side per category). */
  codePrefix: string;
}

export const ITEM_CATEGORY_CONFIG: Record<ItemCategory, ItemCategoryConfig> = {
  raw_material: {
    showSpecStep: true,
    units: { purchase: true, sales: false },
    conversion: "purchase",
    trackInventoryDefault: true,
    pricing: { purchaseCost: true, sellingPrice: false, standardCost: true },
    showTax: true,
    codePrefix: "RM",
  },
  semi_finished_good: {
    showSpecStep: true,
    units: { purchase: false, sales: false },
    conversion: null,
    trackInventoryDefault: true,
    pricing: { purchaseCost: false, sellingPrice: false, standardCost: true },
    showTax: false,
    codePrefix: "SFG",
  },
  finished_good: {
    showSpecStep: true,
    units: { purchase: false, sales: true },
    conversion: "sales",
    trackInventoryDefault: true,
    pricing: { purchaseCost: false, sellingPrice: true, standardCost: true },
    showTax: true,
    codePrefix: "FG",
  },
  consumable: {
    showSpecStep: false,
    units: { purchase: false, sales: false },
    conversion: null,
    trackInventoryDefault: false,
    pricing: { purchaseCost: true, sellingPrice: false, standardCost: true },
    showTax: true,
    codePrefix: "CON",
  },
};

/** Route/label metadata for each module. */
export const ITEM_MODULES: Record<
  ItemCategory,
  { slug: string; singular: string; plural: string }
> = {
  raw_material: { slug: "raw-materials", singular: "Raw Material", plural: "Raw Materials" },
  semi_finished_good: {
    slug: "semi-finished-goods",
    singular: "Semi-Finished Good",
    plural: "Semi-Finished Goods",
  },
  finished_good: { slug: "finished-goods", singular: "Finished Good", plural: "Finished Goods" },
  consumable: { slug: "consumables", singular: "Consumable", plural: "Consumables" },
};

export const itemBasePath = (cat: ItemCategory) => `/dashboard/${ITEM_MODULES[cat].slug}`;
