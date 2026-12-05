import User from "@/models/User";
import Branch from "@/models/Branch";
import { ROLES } from "@/config/constants";
import { plain } from "@/lib/platform/queries";
import { scopeToClinic } from "@/lib/tenant/scope";
import { canManageTarget } from "@/lib/staff/rules";

/**
 * Staff of the signed-in user's clinic.
 * Clinic admins see everyone. Branch managers see the doctors, receptionists and accountants
 * who share a branch with them.
 */
export async function listStaff(user) {
  const filter = {};
  if (user.role !== ROLES.CLINIC_ADMIN) {
    filter.branchIds = { $in: user.branchIds };
    filter.role = { $in: [ROLES.DOCTOR, ROLES.RECEPTIONIST, ROLES.ACCOUNTANT] };
  }

  const [users, branches] = await Promise.all([
    User.find(scopeToClinic(user, filter)).sort({ isActive: -1, name: 1 }).lean(),
    Branch.find(scopeToClinic(user)).select("name isActive").lean(),
  ]);
  const branchName = new Map(branches.map((b) => [String(b._id), b.name]));

  return plain(
    users.map((u) => ({
      id: String(u._id),
      name: u.name,
      email: u.email,
      role: u.role,
      isActive: u.isActive !== false,
      isSelf: String(u._id) === user.id,
      mustChangePassword: u.mustChangePassword === true,
      lastLoginAt: u.lastLoginAt || null,
      branchIds: (u.branchIds || []).map(String),
      branchNames: (u.branchIds || []).map((b) => branchName.get(String(b))).filter(Boolean),
      // The screen shows action buttons only when this is true (the API checks it again).
      canManage: String(u._id) !== user.id && canManageTarget(user, u),
    }))
  );
}

// Active users of the clinic (counted against the plan's user limit).
export async function countActiveUsers(user) {
  return User.countDocuments(scopeToClinic(user, { isActive: true }));
}

// Active branches of the clinic as { id, name }, for the staff form.
export async function listActiveBranches(user) {
  const branches = await Branch.find(scopeToClinic(user, { isActive: true })).sort({ isMain: -1, name: 1 }).select("name").lean();
  return branches.map((b) => ({ id: String(b._id), name: b.name }));
}
