import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiResponse, HTTP_STATUS, validateRequest } from "@/core";
import * as stockMovementsService from "./stock-movements.service";
import {
  stockMovementsQuerySchema,
  movementIdParamSchema,
  type StockMovementsQuery,
  type MovementIdParam,
} from "./stock-movements.validator";

export async function listStockMovementsController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { query: stockMovementsQuerySchema });
  const query = request.query as StockMovementsQuery;
  const { data, meta, summary } = await stockMovementsService.listStockMovements(query);
  const paginated = ApiResponse.paginated(data, meta);
  reply.status(HTTP_STATUS.OK).send({ ...paginated, summary });
}

export async function getStockMovementController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: movementIdParamSchema });
  const { id } = request.params as MovementIdParam;
  const detail = await stockMovementsService.getStockMovement(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(detail));
}
