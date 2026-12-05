import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, readJson } from "@/lib/api-handler";
import { hashPassword } from "@/lib/auth/password.mjs";
import { ROLES } from "@/config/constants";
import { parseStaffInput } from "@/lib/staff/input";
import { allowedBranchIds, assignableRoles } from "@/lib/staff/rules";
import { generateTempPassword } from "@/lib/staff/temp-password";
import { ensureDoctorProfile } from "@/lib/doctors/queries";
import { assertWithinLimit } from "@/lib/subscription/limits";
import { scopeToClinic } from "@/lib/tenant/scope";
import User from "@/models/User";
import Branch from "@/models/Branch";

export const dynamic = "force-dynamic";

/**
 * POST /api/staff  - add a staff member to the signed-in user's clinic.
 * body: { name, email, role, branchIds, password? }
 * The answer contains the temporary password (shown once). The person must change it at first sign in.
 */
export const POST = apiRoute(async ({ request, user }) => {
  const { value, error } = parseStaffInput(await readJson(request), { creating: true });
  if (error) throw new ApiError(error, 400);

  // Only roles this person may hand out.
  if (!assignableRoles(user.role).includes(value.role)) {
    throw new ApiError("You cannot create a user with this role.", 403);
  }

  // Only branches this person may hand out.
  const active = await Branch.find(scopeToClinic(user, { isActive: true })).select("_id").lean();
  const allowed = allowedBranchIds(user, active.map((b) => String(b._id)));
  let branchIds = value.branchIds;
  if (value.role === ROLES.CLINIC_ADMIN) branchIds = allowed; // admins work everywhere
  if (!branchIds.every((id) => allowed.includes(id))) throw new ApiError("Choose branches you have access to.", 403);
  if (branchIds.length === 0) throw new ApiError("Choose at least one branch.", 400);

  // Plan limit on users (active users count).
  const used = await User.countDocuments(scopeToClinic(user, { isActive: true }));
  assertWithinLimit(user, "users", used);

  if (await User.exists({ email: value.email })) throw new ApiError("An account with this email already exists.", 409);

  const temporaryPassword = value.password || generateTempPassword();
  const created = await User.create({
    name: value.name,
    email: value.email,
    passwordHash: await hashPassword(temporaryPassword),
    role: value.role,
    clinicId: user.clinicId, // always from the signed-in user
    branchIds,
    mustChangePassword: true,
  });

  if (created.role === ROLES.DOCTOR) await ensureDoctorProfile(user.clinicId, created._id);

  return ok({ staff: { id: String(created._id), name: created.name, email: created.email }, temporaryPassword }, 201);
}, { permission: "users:create" });
