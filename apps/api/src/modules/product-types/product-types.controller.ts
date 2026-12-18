import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiResponse, HTTP_STATUS, validateRequest } from "@/core";
import * as productTypesService from "./product-types.service";
import {
  productTypeIdParamSchema,
  createProductTypeSchema,
  listProductTypesQuerySchema,
  updateProductTypeSchema,
  type ProductTypeIdParam,
  type CreateProductTypeInput,
  type ListProductTypesQuery,
  type UpdateProductTypeInput,
} from "./product-types.validator";

export async function listProductTypesController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { query: listProductTypesQuerySchema });
  const query = request.query as ListProductTypesQuery;

  const { data, meta } = await productTypesService.listProductTypes(query);

  reply.status(HTTP_STATUS.OK).send(ApiResponse.paginated(data, meta));
}

export async function getProductTypeController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: productTypeIdParamSchema });
  const { id } = request.params as ProductTypeIdParam;

  const productType = await productTypesService.getProductType(id);

  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(productType));
}

export async function createProductTypeController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { body: createProductTypeSchema });
  const body = request.body as CreateProductTypeInput;

  const productType = await productTypesService.createProductType(body);

  reply
    .status(HTTP_STATUS.CREATED)
    .send(ApiResponse.created(productType, "Product type created successfully"));
}

export async function updateProductTypeController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, {
    params: productTypeIdParamSchema,
    body: updateProductTypeSchema,
  });
  const { id } = request.params as ProductTypeIdParam;
  const body = request.body as UpdateProductTypeInput;

  const productType = await productTypesService.updateProductType(id, body);

  reply
    .status(HTTP_STATUS.OK)
    .send(ApiResponse.ok(productType, "Product type updated successfully"));
}

export async function deleteProductTypeController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: productTypeIdParamSchema });
  const { id } = request.params as ProductTypeIdParam;

  await productTypesService.deleteProductType(id);

  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(null, "Product type deleted successfully"));
}
