import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, parseObjectId, readJson } from "@/lib/api-handler";
import { ROLES } from "@/config/constants";
import { parseStaffInput } from "@/lib/staff/input";
import { allowedBranchIds, assignableRoles, canManageTarget, mergeBranchIds } from "@/lib/staff/rules";
import { ensureDoctorProfile } from "@/lib/doctors/queries";
import { assertWithinLimit } from "@/lib/subscription/limits";
import { scopeToClinic } from "@/lib/tenant/scope";
import User from "@/models/User";
import Branch from "@/models/Branch";

export const dynamic = "force-dynamic";

// A clinic must always keep at least one active clinic admin.
async function assertNotLastAdmin(user, target) {
  if (target.role !== ROLES.CLINIC_ADMIN || target.isActive === false) return;
  const others = await User.countDocuments(scopeToClinic(user, { role: ROLES.CLINIC_ADMIN, isActive: true, _id: { $ne: target._id } }));
  if (others === 0) throw new ApiError("The clinic must keep at least one active clinic admin.", 409);
}

/**
 * PATCH /api/staff/:id
 *   { action: "setActive", isActive: true|false }   switch an account on or off
 *   { name, role, branchIds }                       edit the details
 * The user is looked up together with the clinicId, so another clinic's staff is never found.
 */
export const PATCH = apiRoute(async ({ request, user, params }) => {
  const id = parseObjectId(params.id, "staff id");
  const body = await readJson(request);

  const target = await User.findOne(scopeToClinic(user, { _id: id }));
  if (!target) throw new ApiError("Staff member not found.", 404);
  if (!canManageTarget(user, target)) throw new ApiError("You cannot manage this user.", 403);
  const isSelf = String(target._id) === user.id;

  // --- Switch on or off ---
  if (body.action === "setActive") {
    if (isSelf) throw new ApiError("You cannot switch off your own account.", 409);
    const turnOn = body.isActive === true;
    if (!turnOn) await assertNotLastAdmin(user, target);
    if (turnOn && !target.isActive) {
      const used = await User.countDocuments(scopeToClinic(user, { isActive: true }));
      assertWithinLimit(user, "users", used);
    }
    target.isActive = turnOn;
    await target.save();
    return ok({ staff: { id: String(target._id), isActive: target.isActive } });
  }

  // --- Edit details ---
  const { value, error } = parseStaffInput(body);
  if (error) throw new ApiError(error, 400);

  if (value.role !== target.role) {
    if (isSelf) throw new ApiError("You cannot change your own role.", 409);
    if (!assignableRoles(user.role).includes(value.role)) throw new ApiError("You cannot give this role.", 403);
    await assertNotLastAdmin(user, target);
  }

  const active = await Branch.find(scopeToClinic(user, { isActive: true })).select("_id").lean();
  const activeIds = active.map((b) => String(b._id));
  const allowed = allowedBranchIds(user, activeIds);
  if (!value.branchIds.every((b) => allowed.includes(b))) throw new ApiError("Choose branches you have access to.", 403);

  const branchIds = value.role === ROLES.CLINIC_ADMIN ? activeIds : mergeBranchIds(target.branchIds, value.branchIds, allowed);
  if (branchIds.length === 0) throw new ApiError("Choose at least one branch.", 400);

  target.name = value.name;
  target.role = value.role;
  target.branchIds = branchIds;
  await target.save();

  if (target.role === ROLES.DOCTOR) await ensureDoctorProfile(user.clinicId, target._id);
  return ok({ staff: { id: String(target._id), name: target.name } });
}, { permission: "users:update" });
