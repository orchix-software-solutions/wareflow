import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/** Loopback, private, link-local (incl. cloud metadata), CGNAT, unspecified, IPv6 ULA/link-local. */
function isPrivateAddress(ip: string): boolean {
  const v4 = ip.startsWith("::ffff:") ? ip.slice(7) : ip;
  if (isIP(v4) === 4) {
    const [a, b] = v4.split(".").map(Number) as [number, number];
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    );
  }
  const v6 = ip.toLowerCase();
  return (
    v6 === "::" ||
    v6 === "::1" ||
    v6.startsWith("fc") ||
    v6.startsWith("fd") ||
    v6.startsWith("fe80")
  );
}

/**
 * Throws unless `raw` is an http(s) URL whose host resolves only to public addresses.
 * Tenant-supplied webhook URLs go through this so they can't probe our own network.
 * ponytail: check-then-fetch leaves a DNS-rebinding window; pin the resolved IP if that matters.
 */
export async function assertPublicUrl(raw: string, allowPrivate = false): Promise<void> {
  const url = new URL(raw);
  if (url.protocol !== "http:" && url.protocol !== "https:")
    throw new Error("Only http(s) URLs are allowed");
  if (allowPrivate) return;
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host) ? [host] : (await lookup(host, { all: true })).map((a) => a.address);
  if (addresses.length === 0 || addresses.some(isPrivateAddress)) {
    throw new Error("Webhook URL must point to a public internet address");
  }
}
