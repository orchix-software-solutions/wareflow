import { z } from "zod";

export const MODULES = [
  "units",
  "unit_categories",
  "product_types",
  "products",
  "suppliers",
  "warehouses",
  "purchase_orders",
  "goods_received",
  "stock_movements",
  "purchase_returns",
  "quotations",
  "sales_orders",
  "bom",
  "raw_materials",
  "semi_finished_goods",
  "finished_goods",
  "consumables",
] as const;
export type ModuleName = (typeof MODULES)[number];

export const ID_FORMATS = [
  "counter_only",
  "prefix_counter",
  "prefix_date_counter",
  "prefix_random",
  "prefix_date_random",
] as const;

export const DATE_FORMATS = ["YYYY", "YYYYMM", "YYYYMMDD", "DDMMYYYY"] as const;
export const SEPARATORS = ["none", "-", "_", "/"] as const;

export const updateIdConfigurationSchema = z.object({
  isEnabled: z.boolean().optional(),
  prefix: z.string().max(20).optional(),
  separator: z.enum(SEPARATORS).optional(),
  format: z.enum(ID_FORMATS).optional(),
  counterDigits: z.number().int().min(1).max(10).optional(),
  startingCounter: z.number().int().min(1).optional(),
  dateFormat: z.enum(DATE_FORMATS).nullable().optional(),
  randomLength: z.number().int().min(1).max(20).nullable().optional(),
});

export type UpdateIdConfigurationInput = z.infer<typeof updateIdConfigurationSchema>;
