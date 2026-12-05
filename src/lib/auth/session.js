import { cache } from "react";
import { cookies } from "next/headers";
import mongoose from "mongoose";
import { env } from "@/config/env";
import { CLINIC_STATUS, ROLES } from "@/config/constants";
import { signToken, verifyToken } from "@/lib/auth/jwt";
import { permissionsFor } from "@/lib/auth/permissions";
import { connectDB } from "@/lib/db/connect";
import { getSubscriptionState } from "@/lib/subscription/service";
import User from "@/models/User";
import Clinic from "@/models/Clinic";
import Branch from "@/models/Branch";

/**
 * Login session = a signed JWT stored in an httpOnly cookie.
 * "httpOnly" means browser JavaScript cannot read it, which protects it from theft.
 */

// Save the login cookie after a successful sign in or registration.
export async function createSession(user) {
  const token = await signToken({
    sub: String(user._id),
    role: user.role,
    clinicId: user.clinicId ? String(user.clinicId) : null,
    // ver: goes up when the password changes, which ends all older logins.
    // mcp: "must change password", lets the middleware send the user to the account page.
    ver: user.sessionVersion || 0,
    mcp: user.mustChangePassword === true,
  });

  const store = await cookies();
  store.set(env.authCookieName, token, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: "lax",
    path: "/",
    maxAge: env.sessionMaxAgeSeconds,
  });
}

// Remove the login cookie (sign out).
export async function clearSession() {
  const store = await cookies();
  store.set(env.authCookieName, "", { httpOnly: true, path: "/", maxAge: 0 });
  store.set(env.branchCookieName, "", { httpOnly: true, path: "/", maxAge: 0 });
}

/**
 * Who is signed in right now?
 * Returns null if nobody is signed in.
 *
 * The token only proves the person signed in earlier. We ALSO load the user from the
 * database on every request, so a deactivated user, a changed role or a suspended
 * clinic takes effect immediately.
 */
export const getCurrentUser = cache(async () => {
  const store = await cookies();
  const token = store.get(env.authCookieName)?.value;
  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload || !mongoose.isValidObjectId(payload.sub)) return null;

  await connectDB();
  const user = await User.findById(payload.sub).lean();
  if (!user || !user.isActive) return null;
  // A password change or reset ends older logins (their token carries an older "ver").
  if ((payload.ver ?? 0) !== (user.sessionVersion ?? 0)) return null;

  let clinicName = null;
  let subscription = null;
  let branches = [];
  let currentBranchId = null;
  if (user.clinicId) {
    const clinic = await Clinic.findById(user.clinicId).lean();
    if (!clinic || clinic.status !== CLINIC_STATUS.ACTIVE) return null;
    clinicName = clinic.name;
    // Plan, expiry and limits. Clinics from before V3 get a free trial here.
    subscription = await getSubscriptionState(user.clinicId);

    // Branches this user may work in: a clinic admin sees all active branches,
    // everyone else only the branches assigned to them.
    const branchFilter = { clinicId: user.clinicId, isActive: true };
    if (user.role !== ROLES.CLINIC_ADMIN) branchFilter._id = { $in: user.branchIds || [] };
    const found = await Branch.find(branchFilter).sort({ isMain: -1, name: 1 }).select("name code isMain").lean();
    branches = found.map((b) => ({ id: String(b._id), name: b.name, code: b.code || "", isMain: Boolean(b.isMain) }));

    // The branch picked in the top bar (remembered in a cookie), or the first allowed one.
    const chosen = store.get(env.branchCookieName)?.value;
    currentBranchId = (branches.find((b) => b.id === chosen) || branches[0])?.id || null;
  }

  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    clinicId: user.clinicId ? String(user.clinicId) : null,
    clinicName,
    mustChangePassword: user.mustChangePassword === true,
    subscription,
    branches,
    currentBranchId,
    branchIds: (user.branchIds || []).map(String),
    permissions: permissionsFor(user.role),
  };
});
