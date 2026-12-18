import { randomBytes, scryptSync, createCipheriv, createDecipheriv } from "node:crypto";
import { InternalError } from "@/core";
import { env } from "@/config/env";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const KEY_LENGTH = 32;

/**
 * App-level secret-at-rest encryption (SMTP/Gmail passwords), not password hashing.
 * The real secret is JWT_SECRET (already required, already validated as min(16) in
 * env.ts) — deriving from it avoids introducing a second required env var. The salt
 * is a fixed, code-level constant on purpose: it only needs to make the derived key
 * distinct from any other scrypt use of JWT_SECRET, not to be secret itself.
 */
const key = scryptSync(env.JWT_SECRET, "wareflow-email-settings", KEY_LENGTH);

/** Payload format: `<iv-hex>:<authTag-hex>:<ciphertext-hex>`. */
export function encrypt(plaintext: string): string {
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${authTag.toString("hex")}:${ciphertext.toString("hex")}`;
}

export function decrypt(payload: string): string {
  const parts = payload.split(":");
  if (parts.length !== 3) {
    throw new InternalError("Malformed encrypted payload");
  }
  const [ivHex, authTagHex, ciphertextHex] = parts;

  try {
    const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(ivHex!, "hex"));
    decipher.setAuthTag(Buffer.from(authTagHex!, "hex"));
    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(ciphertextHex!, "hex")),
      decipher.final(),
    ]);
    return plaintext.toString("utf8");
  } catch {
    throw new InternalError("Failed to decrypt payload");
  }
}
