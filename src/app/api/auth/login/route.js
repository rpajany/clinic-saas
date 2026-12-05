import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, readJson } from "@/lib/api-handler";
import { hashPassword, verifyPassword } from "@/lib/auth/password.mjs";
import { createSession } from "@/lib/auth/session";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { isEmail, normalizeEmail } from "@/lib/validators";
import { CLINIC_STATUS } from "@/config/constants";
import User, { userToPublic } from "@/models/User";
import Clinic from "@/models/Clinic";

export const dynamic = "force-dynamic";

// POST /api/auth/login   body: { email, password }
export const POST = apiRoute(async ({ request }) => {
  const body = await readJson(request);
  const email = normalizeEmail(body.email);
  const password = String(body.password ?? "");

  if (!isEmail(email) || !password) {
    throw new ApiError("Enter your email and password.", 400);
  }

  // Allow 10 attempts per 15 minutes for each IP + email.
  const limit = checkRateLimit(`login:${getClientIp(request)}:${email}`, { limit: 10, windowMs: 15 * 60 * 1000 });
  if (!limit.allowed) {
    throw new ApiError(`Too many attempts. Try again in ${Math.ceil(limit.retryAfterSeconds / 60)} minutes.`, 429);
  }

  // The password hash is hidden by default, so we ask for it here.
  const user = await User.findOne({ email }).select("+passwordHash");

  // If the email is unknown we still do the same slow hashing work,
  // so attackers cannot tell which emails exist by measuring response time.
  const valid = user ? await verifyPassword(password, user.passwordHash) : (await hashPassword(password), false);

  // One message for every failure so we never reveal which part was wrong.
  if (!valid || !user.isActive) throw new ApiError("Invalid email or password.", 401);

  if (user.clinicId) {
    const clinic = await Clinic.findById(user.clinicId).lean();
    if (!clinic || clinic.status !== CLINIC_STATUS.ACTIVE) {
      throw new ApiError("This clinic account is suspended. Please contact support.", 403);
    }
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  await createSession(user);
  return ok({ user: userToPublic(user) });
}, { auth: false });
