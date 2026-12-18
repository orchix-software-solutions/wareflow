import { BadRequestError, NotFoundError } from "@/core";
import type { Unit } from "@wareflow/db";
import * as unitsRepository from "./units.repository";

/**
 * Reusable unit-conversion engine. Every module that needs to convert a
 * quantity between units (Inventory, Purchasing, Manufacturing, Sales,
 * Reports, ...) must call this service rather than reimplementing the math —
 * it is the single source of truth for how conversion factors are applied.
 *
 * All conversions route through the category's Base Unit; two non-base
 * units are never converted directly into each other.
 */

async function loadUnit(unitId: string): Promise<Unit> {
  const unit = await unitsRepository.findUnitById(unitId);
  if (!unit) {
    throw new NotFoundError("Unit", unitId);
  }
  return unit;
}

function assertConvertible(unit: Unit): void {
  if (unit.isBaseUnit) return;
  if (!unit.supportsConversion) {
    throw new BadRequestError(`Unit "${unit.name}" does not support conversion`);
  }
}

function toBaseQuantity(unit: Unit, quantity: number): number {
  assertConvertible(unit);
  return unit.isBaseUnit ? quantity : quantity * Number(unit.conversionFactor);
}

function fromBaseQuantity(unit: Unit, baseQuantity: number): number {
  assertConvertible(unit);
  if (unit.isBaseUnit) return baseQuantity;
  const factor = Number(unit.conversionFactor);
  if (factor <= 0) {
    throw new BadRequestError(`Unit "${unit.name}" has an invalid conversion factor`);
  }
  return baseQuantity / factor;
}

/** The base unit for the category `unitId` belongs to (returns itself if `unitId` is already the base). */
export async function getBaseUnit(unitId: string): Promise<Unit> {
  const unit = await loadUnit(unitId);
  if (unit.isBaseUnit) return unit;
  assertConvertible(unit);
  if (!unit.baseUnitId) {
    throw new BadRequestError(`Unit "${unit.name}" has no base unit configured`);
  }
  return loadUnit(unit.baseUnitId);
}

/** Converts a quantity expressed in `unitId` into its category's base unit. */
export async function convertToBase(unitId: string, quantity: number): Promise<number> {
  const unit = await loadUnit(unitId);
  return toBaseQuantity(unit, quantity);
}

/** Converts a base-unit quantity into `unitId`'s own unit. */
export async function convertFromBase(baseQuantity: number, unitId: string): Promise<number> {
  const unit = await loadUnit(unitId);
  return fromBaseQuantity(unit, baseQuantity);
}

/** Throws unless `fromUnitId` and `toUnitId` are both convertible units in the same category. */
export async function validateConversion(fromUnitId: string, toUnitId: string): Promise<void> {
  if (fromUnitId === toUnitId) return;
  const [from, to] = await Promise.all([loadUnit(fromUnitId), loadUnit(toUnitId)]);
  if (!from.categoryId || !to.categoryId || from.categoryId !== to.categoryId) {
    throw new BadRequestError(
      `Cannot convert between "${from.name}" and "${to.name}" — they belong to different unit categories`,
    );
  }
  assertConvertible(from);
  assertConvertible(to);
}

/**
 * Converts `quantity` from `fromUnitId` to `toUnitId`, always routing
 * through the shared base unit (never directly between two non-base units).
 */
export async function convert(
  quantity: number,
  fromUnitId: string,
  toUnitId: string,
): Promise<number> {
  if (fromUnitId === toUnitId) return quantity;

  const [from, to] = await Promise.all([loadUnit(fromUnitId), loadUnit(toUnitId)]);
  if (!from.categoryId || !to.categoryId || from.categoryId !== to.categoryId) {
    throw new BadRequestError(
      `Cannot convert between "${from.name}" and "${to.name}" — they belong to different unit categories`,
    );
  }

  const baseQuantity = toBaseQuantity(from, quantity);
  return fromBaseQuantity(to, baseQuantity);
}
