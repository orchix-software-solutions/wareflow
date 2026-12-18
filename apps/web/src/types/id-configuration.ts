export type IdFormat =
  | "counter_only"
  | "prefix_counter"
  | "prefix_date_counter"
  | "prefix_random"
  | "prefix_date_random";
export type IdDateFormat = "YYYY" | "YYYYMM" | "YYYYMMDD" | "DDMMYYYY";
export type Separator = "none" | "-" | "_" | "/";
export type IdModuleName =
  | "units"
  | "unit_categories"
  | "product_types"
  | "products"
  | "suppliers"
  | "purchase_orders"
  | "raw_materials"
  | "semi_finished_goods"
  | "finished_goods"
  | "consumables";

export interface IdConfiguration {
  id: string;
  module: IdModuleName;
  isEnabled: boolean;
  prefix: string;
  separator: Separator;
  format: IdFormat;
  counterDigits: number;
  startingCounter: number;
  currentCounter: number;
  dateFormat: IdDateFormat | null;
  randomLength: number | null;
  preview: string;
  createdAt: string;
  updatedAt: string;
}

export type UpdateIdConfigurationPayload = Partial<
  Omit<IdConfiguration, "id" | "module" | "preview" | "createdAt" | "updatedAt" | "currentCounter">
>;
