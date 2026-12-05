/**
 * Password hashing with Node's built-in "scrypt" (no extra package to install).
 * This file is plain ESM (.mjs) so both the app and the seed script can use it.
 *
 * Stored format:  scrypt:<salt>:<hash>
 * Passwords are never stored as plain text and can never be read back.
 */
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;

export async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const key = await scrypt(password, salt, KEY_LENGTH);
  return `scrypt:${salt}:${key.toString("hex")}`;
}

export async function verifyPassword(password, stored) {
  const [scheme, salt, hash] = String(stored || "").split(":");
  if (scheme !== "scrypt" || !salt || !hash) return false;

  const key = await scrypt(password, salt, KEY_LENGTH);
  const expected = Buffer.from(hash, "hex");
  // timingSafeEqual avoids leaking information through response time.
  return expected.length === key.length && timingSafeEqual(key, expected);
}
