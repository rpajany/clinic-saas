import { SignJWT, jwtVerify } from "jose";
import { env } from "@/config/env";

/**
 * JWT helpers built on "jose" (works in Node.js and the Edge runtime).
 * The login screens and route protection that use these arrive in V2.
 */

// jose needs the secret as bytes, not text.
function getSecretKey() {
  if (!env.jwtSecret) {
    throw new Error("JWT_SECRET is not set. Add it to your .env file.");
  }
  return new TextEncoder().encode(env.jwtSecret);
}

// Create a signed token. "payload" is the data stored inside, e.g. { userId, clinicId, role }.
export async function signToken(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(env.jwtExpiresIn)
    .sign(getSecretKey());
}

// Check a token. Returns the payload if valid, or null if invalid/expired.
export async function verifyToken(token) {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload;
  } catch {
    return null;
  }
}
