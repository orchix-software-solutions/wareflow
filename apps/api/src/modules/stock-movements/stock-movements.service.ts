import { NotFoundError } from "@/core";
import { buildPaginationMeta, type PaginationMeta } from "@/types/common";
import type { StockMovementsQuery } from "./stock-movements.validator";
import type {
  StockMovementRow,
  StockMovementSummary,
  StockMovementDetail,
} from "./stock-movements.types";
import * as repo from "./stock-movements.repository";

export async function listStockMovements(
  query: StockMovementsQuery,
): Promise<{ data: StockMovementRow[]; meta: PaginationMeta; summary: StockMovementSummary }> {
  const { rows, total, summary } = await repo.listMovements(query);
  return {
    data: rows,
    meta: buildPaginationMeta(total, query.page, query.limit),
    summary,
  };
}

export async function getStockMovement(id: string): Promise<StockMovementDetail> {
  const detail = await repo.getMovementById(id);
  if (!detail) throw new NotFoundError("Stock Movement", id);
  return detail;
}
