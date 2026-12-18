import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import type { FastifyInstance } from "fastify";
import { resolveObjectPath } from "@/infra/storage/storage.service";
import { HTTP_STATUS } from "@/core/http-status";

const CONTENT_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
};

export async function uploadsRoute(fastify: FastifyInstance): Promise<void> {
  fastify.get<{ Params: { "*": string } }>(
    "/uploads/*",
    { schema: { tags: ["Uploads"], summary: "Serve an uploaded file from local disk" } },
    async (request, reply) => {
      const objectKey = request.params["*"];

      let fullPath: string;
      try {
        fullPath = resolveObjectPath(objectKey);
      } catch {
        return reply.status(HTTP_STATUS.BAD_REQUEST).send({ message: "Invalid path" });
      }

      const fileStat = await stat(fullPath).catch(() => null);
      if (!fileStat || !fileStat.isFile()) {
        return reply.status(HTTP_STATUS.NOT_FOUND).send({ message: "File not found" });
      }

      const contentType =
        CONTENT_TYPES[path.extname(fullPath).toLowerCase()] ?? "application/octet-stream";

      return (
        reply
          .header("Content-Type", contentType)
          .header("Content-Length", fileStat.size)
          .header("Cache-Control", "public, max-age=31536000, immutable")
          // Uploaded SVGs must never run script on the API origin.
          .header(
            "Content-Security-Policy",
            "default-src 'none'; style-src 'unsafe-inline'; sandbox",
          )
          .header("X-Content-Type-Options", "nosniff")
          .send(createReadStream(fullPath))
      );
    },
  );
}
