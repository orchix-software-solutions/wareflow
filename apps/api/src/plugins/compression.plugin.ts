import fp from "fastify-plugin";
import compress from "@fastify/compress";
import type { FastifyInstance } from "fastify";
import { env } from "@/config/env";

export default fp(
  async function compressionPlugin(fastify: FastifyInstance) {
    if (env.NODE_ENV !== "development") {
      await fastify.register(compress, {
        global: true,
        encodings: ["gzip", "deflate"],
      });
    }
  },
  { name: "compression" },
);
