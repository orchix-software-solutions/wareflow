import type { FastifyReply, FastifyRequest } from "fastify";
import { z, type ZodTypeAny } from "zod";
import {
  ApiResponse,
  HTTP_STATUS,
  validateRequest,
  ValidationError,
  formatZodErrors,
} from "@/core";
import * as productsService from "./products.service";
import type { ImageUpload } from "./products.service";
import {
  productIdParamSchema,
  createProductSchema,
  updateProductSchema,
  listProductsQuerySchema,
  type ProductIdParam,
  type ListProductsQuery,
} from "./products.validator";

/** Validates parsed multipart fields, throwing a formatted ValidationError on failure. */
function parseFields<S extends ZodTypeAny>(schema: S, fields: Record<string, string>): z.infer<S> {
  const result = schema.safeParse(fields);
  if (!result.success) {
    const errors = formatZodErrors(result.error, "body");
    throw new ValidationError(errors, errors[0]?.message ?? "Validation failed");
  }
  return result.data;
}

/** Parses a multipart product request into plain fields plus an optional image file. */
async function parseMultipart(
  request: FastifyRequest,
): Promise<{ fields: Record<string, string>; image?: ImageUpload }> {
  const fields: Record<string, string> = {};
  let image: ImageUpload | undefined;

  for await (const part of request.parts()) {
    if (part.type === "file") {
      const buffer = await part.toBuffer();
      if (part.fieldname === "image" && part.filename) {
        image = { buffer, filename: part.filename, mimetype: part.mimetype };
      }
    } else {
      fields[part.fieldname] = String(part.value);
    }
  }

  return { fields, image };
}

export async function listProductsController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { query: listProductsQuerySchema });
  const query = request.query as ListProductsQuery;
  const { data, meta } = await productsService.listProducts(query);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.paginated(data, meta));
}

export async function getProductController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: productIdParamSchema });
  const { id } = request.params as ProductIdParam;
  const product = await productsService.getProduct(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(product));
}

export async function createProductController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const { fields, image } = await parseMultipart(request);
  const body = parseFields(createProductSchema, fields);
  const product = await productsService.createProduct(body, image, request.user?.sub);
  reply
    .status(HTTP_STATUS.CREATED)
    .send(ApiResponse.created(product, "Product created successfully"));
}

export async function updateProductController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: productIdParamSchema });
  const { id } = request.params as ProductIdParam;
  const { fields, image } = await parseMultipart(request);
  const body = parseFields(updateProductSchema, fields);
  const product = await productsService.updateProduct(id, body, image);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(product, "Product updated successfully"));
}

export async function deleteProductController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  validateRequest(request, { params: productIdParamSchema });
  const { id } = request.params as ProductIdParam;
  await productsService.deleteProduct(id);
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(null, "Product deleted successfully"));
}
