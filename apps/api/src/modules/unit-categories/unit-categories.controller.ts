import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiResponse, HTTP_STATUS, validateRequest } from "@/core";
import * as unitCategoriesService from "./unit-categories.service";
import {
  unitCategoryIdParamSchema,
  createUnitCategorySchema,
  listUnitCategoriesQuerySchema,
  updateUnitCategorySchema,
  type UnitCategoryIdParam,
  type CreateUnitCategoryInput,
  type ListUnitCategoriesQuery,
  type UpdateUnitCategoryInput,
} from "./unit-categories.validator";

export async function listUnitCategoriesController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { query: listUnitCategoriesQuerySchema });
  const query = request.query as ListUnitCategoriesQuery;

  const { data, meta } = await unitCategoriesService.listUnitCategories(query);

  reply.status(HTTP_STATUS.OK).send(ApiResponse.paginated(data, meta));
}

export async function getUnitCategoryController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: unitCategoryIdParamSchema });
  const { id } = request.params as UnitCategoryIdParam;

  const category = await unitCategoriesService.getUnitCategory(id);

  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(category));
}

export async function createUnitCategoryController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { body: createUnitCategorySchema });
  const body = request.body as CreateUnitCategoryInput;

  const category = await unitCategoriesService.createUnitCategory(body);

  reply
    .status(HTTP_STATUS.CREATED)
    .send(ApiResponse.created(category, "Unit category created successfully"));
}

export async function updateUnitCategoryController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, {
    params: unitCategoryIdParamSchema,
    body: updateUnitCategorySchema,
  });
  const { id } = request.params as UnitCategoryIdParam;
  const body = request.body as UpdateUnitCategoryInput;

  const category = await unitCategoriesService.updateUnitCategory(id, body);

  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(category, "Unit category updated successfully"));
}

export async function deleteUnitCategoryController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: unitCategoryIdParamSchema });
  const { id } = request.params as UnitCategoryIdParam;

  await unitCategoriesService.deleteUnitCategory(id);

  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(null, "Unit category deleted successfully"));
}
