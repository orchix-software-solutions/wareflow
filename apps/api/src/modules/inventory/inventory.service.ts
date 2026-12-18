import { BadRequestError, NotFoundError } from "@/core";
import { recordStockMovement } from "@/modules/stock-movements/inventory-movement.service";
import { buildPaginationMeta, type PaginationMeta } from "@/types/common";
import type { StockOverviewQuery, ScanAdjustBody } from "./inventory.validator";
import type { StockOverviewRow, StockSummary, ProductStockDetail } from "./inventory.types";
import * as repo from "./inventory.repository";

export async function listStockOverview(
  query: StockOverviewQuery,
): Promise<{ data: StockOverviewRow[]; meta: PaginationMeta; summary: StockSummary }> {
  const { rows, total, summary } = await repo.listStockOverview(query);
  return {
    data: rows,
    meta: buildPaginationMeta(total, query.page, query.limit),
    summary,
  };
}

export async function getProductStockDetail(productId: string): Promise<ProductStockDetail> {
  const detail = await repo.getProductStockDetail(productId);
  if (!detail) throw new NotFoundError("Product", productId);
  return detail;
}

export async function scanProduct(code: string): Promise<ProductStockDetail> {
  const productId = await repo.findProductIdByCode(code);
  if (!productId) throw new NotFoundError("Product", code);
  return getProductStockDetail(productId);
}

export async function scanAdjust(
  body: ScanAdjustBody,
  userId?: string,
): Promise<ProductStockDetail> {
  // ponytail: read-then-write check, can race under concurrent scans; add a DB CHECK (quantity >= 0) if that matters.
  if (body.quantity < 0) {
    const current = await repo.getStockQuantity(body.productId, body.warehouseId);
    if (current + body.quantity < 0) {
      throw new BadRequestError(`Only ${current} in stock; cannot remove ${-body.quantity}`);
    }
  }
  await recordStockMovement({
    productId: body.productId,
    warehouseId: body.warehouseId,
    type: "stock_adjustment",
    quantity: body.quantity,
    referenceType: "stock_adjustment",
    note: body.note ?? "Handheld scan",
    createdBy: userId ?? null,
  });
  return getProductStockDetail(body.productId);
}
