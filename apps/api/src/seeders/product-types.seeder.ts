import {
  findProductTypeByName,
  insertProductType,
} from "@/modules/product-types/product-types.repository";
import { generateNextId } from "@/modules/id-configurations/id-configurations.service";

interface SeedLogger {
  info: (obj: unknown, msg?: string) => void;
  warn: (obj: unknown, msg?: string) => void;
}

const DEFAULT_PRODUCT_TYPES: readonly string[] = [
  "Raw Material",
  "Semi Finished Good",
  "Finished Good",
  "Consumable",
  "Service",
];

/**
 * Ensures the default set of product types exists. Checks for an existing
 * product type by name before inserting, defending against a prior partial
 * failure where some rows were inserted before the step threw.
 */
export async function seedProductTypes(log: SeedLogger): Promise<void> {
  for (const name of DEFAULT_PRODUCT_TYPES) {
    const existing = await findProductTypeByName(name);
    if (existing) continue;
    const code = await generateNextId("product_types");
    await insertProductType({ name, code, description: null, isActive: true });
  }

  log.info({ count: DEFAULT_PRODUCT_TYPES.length }, "Seeded default product types");
}
