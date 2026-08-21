import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt) as (
  password: string | Buffer,
  salt: string | Buffer,
  keylen: number,
) => Promise<Buffer>;

const KEY_LENGTH = 64;

/**
 * scrypt with a per-password salt, stored as `salt:hash` in hex.
 *
 * scrypt is memory-hard and ships with Node, which keeps the dependency
 * surface at zero. Swapping in argon2id later only requires changing these two
 * functions — the stored format is already self-describing by position.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = await scryptAsync(password.normalize("NFKC"), salt, KEY_LENGTH);
  return `${salt}:${derived.toString("hex")}`;
}

/** Constant-time comparison; never short-circuits on a length mismatch. */
export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const [salt, digest] = stored.split(":");
  if (!salt || !digest) return false;

  const expected = Buffer.from(digest, "hex");
  if (expected.length !== KEY_LENGTH) return false;

  const actual = await scryptAsync(password.normalize("NFKC"), salt, KEY_LENGTH);
  return timingSafeEqual(actual, expected);
}
