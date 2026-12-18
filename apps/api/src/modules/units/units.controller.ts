import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiResponse, HTTP_STATUS, validateRequest } from "@/core";
import * as unitsService from "./units.service";
import {
  unitIdParamSchema,
  createUnitSchema,
  listUnitsQuerySchema,
  updateUnitSchema,
  convertUnitSchema,
  type UnitIdParam,
  type CreateUnitInput,
  type ListUnitsQuery,
  type UpdateUnitInput,
  type ConvertUnitInput,
} from "./units.validator";

export async function listUnitsController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { query: listUnitsQuerySchema });
  const query = request.query as ListUnitsQuery;

  const { data, meta } = await unitsService.listUnits(query);

  reply.status(HTTP_STATUS.OK).send(ApiResponse.paginated(data, meta));
}

export async function getUnitController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: unitIdParamSchema });
  const { id } = request.params as UnitIdParam;

  const unit = await unitsService.getUnit(id);

  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(unit));
}

export async function createUnitController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { body: createUnitSchema });
  const body = request.body as CreateUnitInput;

  const unit = await unitsService.createUnit(body, request.user?.sub);

  reply.status(HTTP_STATUS.CREATED).send(ApiResponse.created(unit, "Unit created successfully"));
}

export async function updateUnitController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, {
    params: unitIdParamSchema,
    body: updateUnitSchema,
  });
  const { id } = request.params as UnitIdParam;
  const body = request.body as UpdateUnitInput;

  const unit = await unitsService.updateUnit(id, body);

  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(unit, "Unit updated successfully"));
}

export async function deleteUnitController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: unitIdParamSchema });
  const { id } = request.params as UnitIdParam;

  await unitsService.deleteUnit(id);

  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(null, "Unit deleted successfully"));
}

export async function convertUnitController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { body: convertUnitSchema });
  const body = request.body as ConvertUnitInput;

  const result = await unitsService.convertUnits(body);

  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(result));
}
