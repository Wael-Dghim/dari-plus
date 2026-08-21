import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * HMAC-SHA256 signing for cookie payloads (session, cart).
 *
 * Format: `<base64url(json)>.<base64url(sig)>`. The payload is readable — it is
 * signed, not encrypted — so nothing secret goes in one. What it guarantees is
 * that a client cannot forge a customer id or slip an extra cart line in.
 */

const DEV_FALLBACK_SECRET =
  "dari-plus-development-secret-do-not-use-in-production";

function secret(): string {
  const configured = process.env.AUTH_SECRET;
  if (configured && configured.length >= 16) return configured;

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "AUTH_SECRET must be set to at least 16 characters in production.",
    );
  }
  return DEV_FALLBACK_SECRET;
}

const b64url = (input: Buffer | string): string =>
  Buffer.from(input).toString("base64url");

export function sign<T>(payload: T): string {
  const body = b64url(JSON.stringify(payload));
  const sig = createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

/** Returns null on any tampering, malformed input, or secret rotation. */
export function unsign<T>(token: string | undefined): T | null {
  if (!token) return null;

  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;

  const body = token.slice(0, dot);
  const provided = Buffer.from(token.slice(dot + 1), "base64url");
  const expected = createHmac("sha256", secret()).update(body).digest();

  if (provided.length !== expected.length) return null;
  if (!timingSafeEqual(provided, expected)) return null;

  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}
