import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { currentOrgId } from "@wareflow/db";
import { env } from "@/config/env";
import { logger } from "@/core";

type UploadFileParams = {
  buffer: Buffer;
  objectKey: string;
  mimeType: string;
};

type UploadFileResult = {
  objectKey: string;
  bucket: string;
  url: string;
};

/** Absolute root directory that all uploads live under. */
const STORAGE_ROOT = path.resolve(process.cwd(), env.UPLOAD_DIR);

/**
 * Resolves an object key to an absolute path inside STORAGE_ROOT, rejecting any
 * key that would escape the root (e.g. via a `../` in a user-supplied filename).
 */
function resolveObjectPath(objectKey: string): string {
  const full = path.resolve(STORAGE_ROOT, objectKey);
  if (full !== STORAGE_ROOT && !full.startsWith(STORAGE_ROOT + path.sep)) {
    throw new Error(`Invalid object key: ${objectKey}`);
  }
  return full;
}

/**
 * Ensures the upload root directory exists. Safe to call on every startup — a
 * no-op if it already exists. (Kept named `ensureBucket` so callers are unchanged.)
 */
export async function ensureBucket(): Promise<void> {
  await mkdir(STORAGE_ROOT, { recursive: true });
}

/**
 * Every upload made inside an organization lives under org/<orgId>/ so one org can't
 * guess another's paths, and the file-name segment is reduced to safe characters.
 */
function tenantKey(objectKey: string): string {
  const parts = objectKey.split("/");
  parts[parts.length - 1] = parts[parts.length - 1]!.replace(/[^A-Za-z0-9._-]/g, "_");
  const safe = parts.join("/");
  const orgId = currentOrgId();
  return orgId && !safe.startsWith("org/") ? `org/${orgId}/${safe}` : safe;
}

/** Writes a file buffer to local disk and returns its public URL. */
export async function uploadFile(params: UploadFileParams): Promise<UploadFileResult> {
  const objectKey = tenantKey(params.objectKey);
  const { buffer } = params;
  const fullPath = resolveObjectPath(objectKey);

  await mkdir(path.dirname(fullPath), { recursive: true });
  await writeFile(fullPath, buffer);

  return {
    objectKey,
    bucket: env.UPLOAD_DIR,
    url: getPublicUrl(objectKey),
  };
}

/**
 * Deletes an object from disk. Best-effort — a missing file (or any other
 * failure) is logged, never thrown.
 */
export async function deleteFile(objectKey: string): Promise<void> {
  try {
    await unlink(resolveObjectPath(objectKey));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return;
    logger.warn({ err, objectKey }, "Failed to delete object from storage — ignoring");
  }
}

/** Builds the public URL for an object key without touching the filesystem. */
export function getPublicUrl(objectKey: string): string {
  return `${env.PUBLIC_URL}/uploads/${objectKey}`;
}

/** Absolute root path, exported for the static-serving route. */
export { STORAGE_ROOT, resolveObjectPath };
