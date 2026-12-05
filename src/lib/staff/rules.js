import { ROLES } from "@/config/constants";

/**
 * Who may create and manage whom. (Pure functions, easy to test.)
 *
 *  - Clinic admin: can create and manage every role in the clinic, in every branch.
 *  - Branch manager: can create and manage doctors, receptionists and accountants,
 *    but only in the branches the manager belongs to.
 *  - Nobody else can manage staff.
 *  - Nobody can change their own role or switch off their own account.
 */
const FRONT_LINE = [ROLES.DOCTOR, ROLES.RECEPTIONIST, ROLES.ACCOUNTANT];

// Roles this person is allowed to give to someone.
export function assignableRoles(actorRole) {
  if (actorRole === ROLES.CLINIC_ADMIN) return [ROLES.CLINIC_ADMIN, ROLES.BRANCH_MANAGER, ...FRONT_LINE];
  if (actorRole === ROLES.BRANCH_MANAGER) return [...FRONT_LINE];
  return [];
}

// Branch ids this person may hand out. Clinic admins may use every active branch of the clinic.
export function allowedBranchIds(actor, activeBranchIds) {
  const all = activeBranchIds.map(String);
  if (actor.role === ROLES.CLINIC_ADMIN) return all;
  const mine = new Set((actor.branchIds || []).map(String));
  return all.filter((id) => mine.has(id));
}

// May this person edit, switch off or reset the password of this existing user?
export function canManageTarget(actor, target) {
  if (actor.role === ROLES.CLINIC_ADMIN) return true;
  if (actor.role !== ROLES.BRANCH_MANAGER) return false;
  if (!FRONT_LINE.includes(target.role)) return false;
  const mine = new Set((actor.branchIds || []).map(String));
  return (target.branchIds || []).some((b) => mine.has(String(b)));
}

/**
 * Works out the final branch list when someone edits a user.
 * A branch manager can only change the branches they own; branches they cannot see stay as they were.
 */
export function mergeBranchIds(existing, requested, allowed) {
  const allowedSet = new Set(allowed.map(String));
  const kept = (existing || []).map(String).filter((id) => !allowedSet.has(id));
  return [...new Set([...kept, ...requested.map(String)])];
}
