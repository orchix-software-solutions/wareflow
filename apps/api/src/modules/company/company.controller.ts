import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiResponse, HTTP_STATUS } from "@/core";
import * as companyService from "./company.service";
import { updateCompanySettingsSchema } from "./company.validator";

export async function getCompanySettingsController(
  _request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const result = await companyService.getCompanySettings();
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(result));
}

export async function updateCompanySettingsController(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const fields: Record<string, string> = {};
  let logoUpload: { buffer: Buffer; mimetype: string } | undefined;

  for await (const part of request.parts()) {
    if (part.type === "file" && part.fieldname === "companyLogo") {
      logoUpload = { buffer: await part.toBuffer(), mimetype: part.mimetype };
    } else if (part.type === "field") {
      fields[part.fieldname] = part.value as string;
    }
  }

  const body = updateCompanySettingsSchema.parse(fields);
  const result = await companyService.updateCompanySettings(body, logoUpload);
  reply
    .status(HTTP_STATUS.OK)
    .send(ApiResponse.ok(result, "Company settings updated successfully"));
}
