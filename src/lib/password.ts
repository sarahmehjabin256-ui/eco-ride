import { pbkdf2, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const pbkdf2Async = promisify(pbkdf2);

/**
 * Passwords are hashed with PBKDF2-HMAC-SHA256: SHA-256 applied through a
 * per-user random salt and many iterations, so identical passwords produce
 * different hashes and brute-forcing a leaked hash is expensive.
 * (A single unsalted SHA-256 pass is far too fast to protect passwords.)
 *
 * Stored format: pbkdf2_sha256$<iterations>$<salt b64>$<hash b64>
 */
const ALGORITHM = "pbkdf2_sha256";
const DIGEST = "sha256";
// OWASP 2023+ recommendation for PBKDF2-HMAC-SHA256.
export const DEFAULT_ITERATIONS = 600_000;
const SALT_BYTES = 16;
const KEY_BYTES = 32;

export async function hashPassword(
  password: string,
  iterations: number = DEFAULT_ITERATIONS,
): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const hash = await pbkdf2Async(password, salt, iterations, KEY_BYTES, DIGEST);
  return [
    ALGORITHM,
    iterations,
    salt.toString("base64"),
    hash.toString("base64"),
  ].join("$");
}

export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 4 || parts[0] !== ALGORITHM) return false;
  const iterations = Number(parts[1]);
  if (!Number.isInteger(iterations) || iterations < 1) return false;
  const salt = Buffer.from(parts[2], "base64");
  const expected = Buffer.from(parts[3], "base64");
  if (expected.length !== KEY_BYTES) return false;
  const actual = await pbkdf2Async(
    password,
    salt,
    iterations,
    expected.length,
    DIGEST,
  );
  return timingSafeEqual(actual, expected);
}

/** True when a stored hash uses fewer iterations than today's default. */
export function needsRehash(stored: string): boolean {
  const iterations = Number(stored.split("$")[1]);
  return !(iterations >= DEFAULT_ITERATIONS);
}
