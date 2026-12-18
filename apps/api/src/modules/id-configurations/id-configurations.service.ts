import { NotFoundError } from "@/core";
import { generateId, previewId } from "@/infra/id-generator";
import * as repo from "./id-configurations.repository";
import { MODULES } from "./id-configurations.validator";
import type { IdConfigurationResponse } from "./id-configurations.types";
import type { UpdateIdConfigurationInput } from "./id-configurations.validator";
import type { IdConfiguration } from "@wareflow/db";

const DEFAULTS: Record<string, Partial<IdConfiguration>> = {
  units: { prefix: "UNIT", format: "prefix_counter", counterDigits: 6 },
  unit_categories: { prefix: "UCAT", format: "prefix_counter", counterDigits: 6 },
  product_types: { prefix: "PTYPE", format: "prefix_counter", counterDigits: 6 },
  products: { prefix: "PROD", format: "prefix_date_counter", counterDigits: 6 },
  suppliers: { prefix: "SUP", format: "prefix_counter", counterDigits: 6 },
  warehouses: { prefix: "WH", format: "prefix_counter", counterDigits: 6 },
  purchase_orders: { prefix: "PO", format: "prefix_date_counter", counterDigits: 4 },
  stock_movements: { prefix: "MOV", format: "prefix_date_counter", counterDigits: 6 },
  purchase_returns: { prefix: "PR", format: "prefix_date_counter", counterDigits: 4 },
  quotations: { prefix: "QT", format: "prefix_date_counter", counterDigits: 4 },
  sales_orders: { prefix: "SO", format: "prefix_date_counter", counterDigits: 4 },
  bom: { prefix: "BOM", format: "prefix_counter", counterDigits: 5 },
  raw_materials: { prefix: "RM", format: "prefix_counter", counterDigits: 6 },
  semi_finished_goods: { prefix: "SFG", format: "prefix_counter", counterDigits: 6 },
  finished_goods: { prefix: "FG", format: "prefix_counter", counterDigits: 6 },
  consumables: { prefix: "CON", format: "prefix_counter", counterDigits: 6 },
};

function toResponse(row: IdConfiguration): IdConfigurationResponse {
  const preview = previewId({
    isEnabled: true,
    prefix: row.prefix,
    separator: row.separator,
    format: row.format,
    counterDigits: row.counterDigits,
    startingCounter: row.startingCounter,
    currentCounter: row.currentCounter + 1,
    dateFormat: row.dateFormat,
    randomLength: row.randomLength,
  });
  return {
    id: row.id,
    module: row.module,
    isEnabled: row.isEnabled,
    prefix: row.prefix,
    separator: row.separator,
    format: row.format,
    counterDigits: row.counterDigits,
    startingCounter: row.startingCounter,
    currentCounter: row.currentCounter,
    dateFormat: row.dateFormat,
    randomLength: row.randomLength,
    preview,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function ensureModuleConfig(module: string): Promise<IdConfiguration> {
  const existing = await repo.findByModule(module);
  if (existing) return existing;
  const defaults = DEFAULTS[module] ?? {};
  return repo.upsertConfig(module, {
    prefix: (defaults as Partial<IdConfiguration>).prefix ?? "",
    format: (defaults as Partial<IdConfiguration>).format ?? "prefix_counter",
    counterDigits: (defaults as Partial<IdConfiguration>).counterDigits ?? 6,
    separator: "-",
    startingCounter: 1,
    currentCounter: 0,
    isEnabled: true,
  });
}

export async function getAllConfigurations(): Promise<IdConfigurationResponse[]> {
  await Promise.all(MODULES.map((m) => ensureModuleConfig(m)));
  const rows = await repo.findAll();
  return rows.map(toResponse);
}

export async function getConfiguration(module: string): Promise<IdConfigurationResponse> {
  if (!MODULES.includes(module as (typeof MODULES)[number])) {
    throw new NotFoundError("ID Configuration", module);
  }
  const row = await ensureModuleConfig(module);
  return toResponse(row);
}

export async function updateConfiguration(
  module: string,
  input: UpdateIdConfigurationInput,
): Promise<IdConfigurationResponse> {
  if (!MODULES.includes(module as (typeof MODULES)[number])) {
    throw new NotFoundError("ID Configuration", module);
  }
  const data: typeof input & { currentCounter?: number } = { ...input };
  if (input.startingCounter !== undefined) {
    data.currentCounter = input.startingCounter - 1;
  }
  const row = await repo.upsertConfig(module, data);
  return toResponse(row);
}

export async function generateNextId(module: string): Promise<string | null> {
  const config = await getConfiguration(module);
  if (!config.isEnabled) return null;
  const newCounter = await repo.incrementCounter(module);
  return generateId({ ...config, currentCounter: newCounter });
}
