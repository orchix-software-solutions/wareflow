import {
  findUnitCategoryByName,
  insertUnitCategory,
} from "@/modules/unit-categories/unit-categories.repository";
import { generateNextId } from "@/modules/id-configurations/id-configurations.service";

interface SeedLogger {
  info: (obj: unknown, msg?: string) => void;
  warn: (obj: unknown, msg?: string) => void;
}

const DEFAULT_CATEGORIES: readonly string[] = [
  "Length",
  "Weight",
  "Quantity",
  "Volume",
  "Area",
  "Time",
  "Package",
  "GSM",
  "BF",
  "Percentage",
];

/**
 * Ensures the default set of unit categories exists. Checks for an existing
 * category by name before inserting, defending against a prior partial
 * failure where some categories were inserted before the step threw.
 */
export async function seedUnitCategories(log: SeedLogger): Promise<void> {
  for (const name of DEFAULT_CATEGORIES) {
    const existing = await findUnitCategoryByName(name);
    if (existing) continue;
    const code = await generateNextId("unit_categories");
    await insertUnitCategory({ name, code, description: null, isActive: true });
  }

  log.info({ count: DEFAULT_CATEGORIES.length }, "Seeded default unit categories");
}
