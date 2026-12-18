import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiResponse, HTTP_STATUS, validateRequest } from "@/core";
import * as warehousesService from "./warehouses.service";
import {
  warehouseIdParamSchema,
  createWarehouseSchema,
  updateWarehouseSchema,
  listWarehousesQuerySchema,
  type WarehouseIdParam,
  type CreateWarehouseInput,
  type UpdateWarehouseInput,
  type ListWarehousesQuery,
} from "./warehouses.validator";

export async function listWarehousesController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { query: listWarehousesQuerySchema });
  const query = request.query as ListWarehousesQuery;
  const { data, meta } = await warehousesService.listWarehouses(query);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.paginated(data, meta));
}

export async function getWarehouseController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: warehouseIdParamSchema });
  const { id } = request.params as WarehouseIdParam;
  const warehouse = await warehousesService.getWarehouse(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(warehouse));
}

export async function createWarehouseController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { body: createWarehouseSchema });
  const body = request.body as CreateWarehouseInput;
  const warehouse = await warehousesService.createWarehouse(body);
  reply
    .status(HTTP_STATUS.CREATED)
    .send(ApiResponse.created(warehouse, "Warehouse created successfully"));
}

export async function updateWarehouseController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: warehouseIdParamSchema, body: updateWarehouseSchema });
  const { id } = request.params as WarehouseIdParam;
  const body = request.body as UpdateWarehouseInput;
  const warehouse = await warehousesService.updateWarehouse(id, body);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(warehouse, "Warehouse updated successfully"));
}

export async function deleteWarehouseController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: warehouseIdParamSchema });
  const { id } = request.params as WarehouseIdParam;
  await warehousesService.deleteWarehouse(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(null, "Warehouse deleted successfully"));
}
