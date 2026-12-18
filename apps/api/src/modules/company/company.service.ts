import { InternalError, UnprocessableError } from "@/core";
import { uploadFile, deleteFile } from "@/infra";
import { findCompanySettings, upsertCompanySettings } from "./company.repository";
import { upsertAsset, findAssetByKey } from "@/modules/branding/branding.repository";
import { allowedLogoMimeTypeSchema, type UpdateCompanySettingsInput } from "./company.validator";
import type { CompanySettingsResponse } from "./company.types";
import type { ApplicationAsset, CompanySettings } from "@wareflow/db";

const COMPANY_LOGO_KEY = "company-logo";

const MIME_EXTENSIONS: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/svg+xml": ".svg",
};

function toResponse(
  row: CompanySettings | undefined,
  logo: ApplicationAsset | undefined,
): CompanySettingsResponse {
  return {
    companyName: row?.companyName ?? "",
    email: row?.email ?? "",
    phone: row?.phone ?? "",
    website: row?.website ?? "",
    taxId: row?.taxId ?? "",
    addressLine1: row?.addressLine1 ?? "",
    addressLine2: row?.addressLine2 ?? "",
    city: row?.city ?? "",
    state: row?.state ?? "",
    country: row?.country ?? "",
    postalCode: row?.postalCode ?? "",
    logoUrl: logo?.url ?? null,
    logoUpdatedAt: logo?.updatedAt?.toISOString() ?? null,
  };
}

export async function getCompanySettings(): Promise<CompanySettingsResponse> {
  const [row, logo] = await Promise.all([findCompanySettings(), findAssetByKey(COMPANY_LOGO_KEY)]);
  return toResponse(row, logo);
}

export async function updateCompanySettings(
  input: UpdateCompanySettingsInput,
  logoUpload?: { buffer: Buffer; mimetype: string },
): Promise<CompanySettingsResponse> {
  const row = await upsertCompanySettings(input);
  let logo = await findAssetByKey(COMPANY_LOGO_KEY);

  if (logoUpload) {
    const parseResult = allowedLogoMimeTypeSchema.safeParse(logoUpload.mimetype);
    if (!parseResult.success) {
      throw new UnprocessableError(`Unsupported logo file type: ${logoUpload.mimetype}`);
    }
    const ext = MIME_EXTENSIONS[logoUpload.mimetype] ?? "";
    const objectKey = `company/logo-${Date.now()}${ext}`;
    const uploaded = await uploadFile({
      buffer: logoUpload.buffer,
      objectKey,
      mimeType: logoUpload.mimetype,
    });
    const saved = await upsertAsset({
      key: COMPANY_LOGO_KEY,
      objectKey: uploaded.objectKey,
      bucket: uploaded.bucket,
      mimeType: logoUpload.mimetype,
      fileSize: logoUpload.buffer.length,
      url: uploaded.url,
    });
    if (!saved) throw new InternalError("Failed to save company logo");
    if (logo) await deleteFile(logo.objectKey);
    logo = saved;
  }

  return toResponse(row, logo);
}
