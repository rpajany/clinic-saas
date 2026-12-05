import { randomBytes } from "node:crypto";
import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, readJson } from "@/lib/api-handler";
import { hashPassword } from "@/lib/auth/password.mjs";
import { createSession } from "@/lib/auth/session";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { cleanText, isEmail, normalizeEmail, passwordProblem, slugify } from "@/lib/validators";
import { ROLES } from "@/config/constants";
import Clinic from "@/models/Clinic";
import { defaultClinicSettings } from "@/config/clinic-options";
import Branch from "@/models/Branch";
import User, { userToPublic } from "@/models/User";
import Subscription from "@/models/Subscription";
import { ensureTrialSubscription } from "@/lib/subscription/service";

export const dynamic = "force-dynamic";

// Creates the clinic. If the slug is taken, adds a short random ending and retries.
async function createClinic(data) {
  const base = slugify(data.name);
  for (let attempt = 0; attempt < 5; attempt++) {
    const slug = attempt === 0 ? base : `${base}-${randomBytes(2).toString("hex")}`;
    try {
      return await Clinic.create({ ...data, slug });
    } catch (error) {
      if (error?.code === 11000 && error?.keyPattern?.slug) continue; // slug taken, try again
      throw error;
    }
  }
  throw new ApiError("Could not create the clinic. Please try again.", 500);
}

/**
 * POST /api/auth/register-clinic
 * body: { clinicName, adminName, email, phone?, password }
 * Creates: the clinic, its Main Branch, a free trial and the first user (clinic admin), then signs them in.
 */
export const POST = apiRoute(async ({ request }) => {
  const body = await readJson(request);

  const clinicName = cleanText(body.clinicName, 120);
  const adminName = cleanText(body.adminName, 80);
  const email = normalizeEmail(body.email);
  const phone = cleanText(body.phone, 30);
  const password = String(body.password ?? "");

  // --- Validate input ---
  if (clinicName.length < 2) throw new ApiError("Enter the clinic name.", 400);
  if (adminName.length < 2) throw new ApiError("Enter your full name.", 400);
  if (!isEmail(email)) throw new ApiError("Enter a valid email address.", 400);
  const problem = passwordProblem(password);
  if (problem) throw new ApiError(problem, 400);

  // Allow 5 registrations per hour for each IP.
  const limit = checkRateLimit(`register:${getClientIp(request)}`, { limit: 5, windowMs: 60 * 60 * 1000 });
  if (!limit.allowed) {
    throw new ApiError(`Too many attempts. Try again in ${Math.ceil(limit.retryAfterSeconds / 60)} minutes.`, 429);
  }

  if (await User.exists({ email })) {
    throw new ApiError("An account with this email already exists.", 409);
  }

  // --- Create clinic, main branch and admin user ---
  // MongoDB on a single server has no multi-document transactions,
  // so if a step fails we remove what was already created.
  let clinic = null;
  let user = null;
  try {
    clinic = await createClinic({ name: clinicName, email, phone, settings: defaultClinicSettings() });
    const branch = await Branch.create({ clinicId: clinic._id, name: "Main Branch", code: "MAIN", isMain: true });
    await ensureTrialSubscription(clinic._id); // every new clinic starts with a free trial
    user = await User.create({
      name: adminName,
      email,
      passwordHash: await hashPassword(password),
      role: ROLES.CLINIC_ADMIN,
      clinicId: clinic._id,
      branchIds: [branch._id],
    });
  } catch (error) {
    if (clinic) {
      await Subscription.deleteMany({ clinicId: clinic._id });
      await Branch.deleteMany({ clinicId: clinic._id });
      await Clinic.deleteOne({ _id: clinic._id });
    }
    throw error;
  }

  await createSession(user);
  return ok({ user: userToPublic(user), clinic: { id: String(clinic._id), name: clinic.name, slug: clinic.slug } }, 201);
}, { auth: false });
