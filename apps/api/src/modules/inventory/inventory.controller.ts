import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiResponse, HTTP_STATUS, validateRequest } from "@/core";
import * as inventoryService from "./inventory.service";
import {
  stockOverviewQuerySchema,
  productIdParamSchema,
  scanCodeParamSchema,
  scanAdjustSchema,
  type StockOverviewQuery,
  type ProductIdParam,
  type ScanCodeParam,
  type ScanAdjustBody,
} from "./inventory.validator";

export async function listStockOverviewController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { query: stockOverviewQuerySchema });
  const query = request.query as StockOverviewQuery;
  const { data, meta, summary } = await inventoryService.listStockOverview(query);
  const paginated = ApiResponse.paginated(data, meta);
  reply.status(HTTP_STATUS.OK).send({ ...paginated, summary });
}

export async function getProductStockDetailController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: productIdParamSchema });
  const { productId } = request.params as ProductIdParam;
  const detail = await inventoryService.getProductStockDetail(productId);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(detail));
}

export async function scanProductController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: scanCodeParamSchema });
  const { code } = request.params as ScanCodeParam;
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(await inventoryService.scanProduct(code)));
}

export async function scanAdjustController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { body: scanAdjustSchema });
  const detail = await inventoryService.scanAdjust(
    request.body as ScanAdjustBody,
    request.user?.sub,
  );
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(detail));
}
