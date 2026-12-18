import {
  findUnitByName,
  findUnitById,
  insertUnit,
  updateUnit,
  setAsDefault,
} from "@/modules/units/units.repository";
import { findUnitCategoryByName } from "@/modules/unit-categories/unit-categories.repository";
import { generateNextId } from "@/modules/id-configurations/id-configurations.service";

interface SeedLogger {
  info: (obj: unknown, msg?: string) => void;
  warn: (obj: unknown, msg?: string) => void;
}

interface SeedUnitDef {
  name: string;
  shortCode: string;
  isDefault?: boolean;
  category?: string;
  isBaseUnit?: boolean;
  /** For non-base units: the name of this unit's base unit, in the same category. */
  baseUnitName?: string;
  /** For non-base units: 1 of this unit === conversionFactor of the base unit. */
  conversionFactor?: number;
}

const DEFAULT_UNITS: readonly SeedUnitDef[] = [
  { name: "Piece", shortCode: "pc", isDefault: true, category: "Quantity", isBaseUnit: true },
  {
    name: "Dozen",
    shortCode: "dz",
    category: "Quantity",
    baseUnitName: "Piece",
    conversionFactor: 12,
  },
  {
    name: "Pair",
    shortCode: "pair",
    category: "Quantity",
    baseUnitName: "Piece",
    conversionFactor: 2,
  },
  {
    name: "Pallet",
    shortCode: "plt",
    category: "Quantity",
    baseUnitName: "Piece",
    conversionFactor: 500,
  },

  { name: "Gram", shortCode: "g", category: "Weight", isBaseUnit: true },
  {
    name: "Kilogram",
    shortCode: "kg",
    category: "Weight",
    baseUnitName: "Gram",
    conversionFactor: 1000,
  },

  { name: "Millimeter", shortCode: "mm", category: "Length", isBaseUnit: true },
  {
    name: "Centimeter",
    shortCode: "cm",
    category: "Length",
    baseUnitName: "Millimeter",
    conversionFactor: 10,
  },
  {
    name: "Meter",
    shortCode: "m",
    category: "Length",
    baseUnitName: "Millimeter",
    conversionFactor: 1000,
  },
  {
    name: "Inch",
    shortCode: "in",
    category: "Length",
    baseUnitName: "Millimeter",
    conversionFactor: 25.4,
  },

  { name: "Milliliter", shortCode: "ml", category: "Volume", isBaseUnit: true },
  {
    name: "Liter",
    shortCode: "L",
    category: "Volume",
    baseUnitName: "Milliliter",
    conversionFactor: 1000,
  },

  { name: "Box", shortCode: "box", category: "Package", isBaseUnit: true },
  { name: "Pack", shortCode: "pack", category: "Package" },

  // Packaging-industry single-unit categories.
  { name: "GSM", shortCode: "gsm", category: "GSM", isBaseUnit: true },
  { name: "BF", shortCode: "bf", category: "BF", isBaseUnit: true },
  { name: "Percentage", shortCode: "%", category: "Percentage", isBaseUnit: true },
];

/** Links every def with a `baseUnitName` to its base unit's real row id, once both rows exist. */
async function linkBaseUnits(idByName: Map<string, string>): Promise<void> {
  for (const def of DEFAULT_UNITS) {
    if (!def.baseUnitName) continue;
    const unitId = idByName.get(def.name);
    const baseId = idByName.get(def.baseUnitName);
    if (!unitId || !baseId) continue;

    const current = await findUnitById(unitId);
    if (current?.baseUnitId === baseId) continue;

    await updateUnit(unitId, {
      baseUnitId: baseId,
      supportsConversion: true,
      isBaseUnit: false,
      conversionFactor: String(def.conversionFactor ?? 1),
    });
  }
}

/**
 * Ensures the default set of units exists, marking "Piece" as the default
 * unit. Checks for an existing unit by name before inserting, defending
 * against a prior partial failure where some units were inserted before the
 * step threw (the seed_trackers flag would not have been set in that case,
 * so this step would retry from scratch on next boot).
 */
export async function seedUnits(log: SeedLogger): Promise<void> {
  const idByName = new Map<string, string>();
  let defaultUnitId: string | undefined;

  for (const def of DEFAULT_UNITS) {
    const existing = await findUnitByName(def.name);
    if (existing) {
      idByName.set(def.name, existing.id);
      if (def.isDefault) defaultUnitId = existing.id;
      continue;
    }

    const category = def.category ? await findUnitCategoryByName(def.category) : undefined;
    const code = await generateNextId("units");

    const created = await insertUnit({
      name: def.name,
      code,
      shortCode: def.shortCode,
      description: null,
      isActive: true,
      isDefault: false,
      categoryId: category?.id ?? null,
      supportsConversion: Boolean(def.isBaseUnit || def.baseUnitName),
      isBaseUnit: Boolean(def.isBaseUnit),
      baseUnitId: null,
      conversionFactor: def.isBaseUnit ? "1" : "1",
    });
    idByName.set(def.name, created.id);
    if (def.isDefault) defaultUnitId = created.id;
  }

  await linkBaseUnits(idByName);

  if (defaultUnitId) {
    await setAsDefault(defaultUnitId);
  }

  log.info({ count: DEFAULT_UNITS.length }, "Seeded default units");
}

/**
 * One-time upgrade for installs where `seedUnits` already ran before
 * categories/conversion existed: categorizes any pre-existing unit that is
 * still uncategorized, and inserts any demo unit from `DEFAULT_UNITS` that
 * didn't exist yet (e.g. Millimeter, Dozen, Pallet).
 */
export async function backfillUnitConversion(log: SeedLogger): Promise<void> {
  const idByName = new Map<string, string>();
  let updatedCount = 0;
  let insertedCount = 0;

  for (const def of DEFAULT_UNITS) {
    const existing = await findUnitByName(def.name);

    if (existing) {
      idByName.set(def.name, existing.id);
      if (existing.categoryId) continue;

      const category = def.category ? await findUnitCategoryByName(def.category) : undefined;
      if (!category) continue;

      await updateUnit(existing.id, {
        categoryId: category.id,
        supportsConversion: Boolean(def.isBaseUnit || def.baseUnitName),
        isBaseUnit: Boolean(def.isBaseUnit),
      });
      updatedCount += 1;
      continue;
    }

    const category = def.category ? await findUnitCategoryByName(def.category) : undefined;
    const code = await generateNextId("units");
    const created = await insertUnit({
      name: def.name,
      code,
      shortCode: def.shortCode,
      description: null,
      isActive: true,
      isDefault: false,
      categoryId: category?.id ?? null,
      supportsConversion: Boolean(def.isBaseUnit || def.baseUnitName),
      isBaseUnit: Boolean(def.isBaseUnit),
      baseUnitId: null,
      conversionFactor: "1",
    });
    idByName.set(def.name, created.id);
    insertedCount += 1;
  }

  await linkBaseUnits(idByName);

  log.info({ updatedCount, insertedCount }, "Backfilled unit categories and conversion links");
}
