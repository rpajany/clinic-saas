import { ROLES } from "@/config/constants";

/**
 * TENANT ISOLATION helpers.
 *
 * Rule: every database query for clinic data must include the signed-in user's
 * clinicId. These helpers build that filter for you, so you cannot forget it.
 *
 *   const patients = await Patient.find(scopeToClinic(user, { name: /ali/i }));
 *
 * The clinicId always comes from the signed-in user, NEVER from the request body
 * or URL, so a user cannot read another clinic's data by changing a value.
 */

// Adds { clinicId } to a filter. Throws if the user has no clinic (e.g. Super Admin).
export function scopeToClinic(user, filter = {}) {
  if (!user?.clinicId) {
    throw new Error("This action needs a signed-in clinic user.");
  }
  // clinicId is placed LAST so it can never be overridden by the filter.
  return { ...filter, clinicId: user.clinicId };
}

// Same as scopeToClinic, and also limits staff to their own branches.
// Clinic admins can see every branch of their clinic.
export function scopeToBranches(user, filter = {}) {
  const scoped = scopeToClinic(user, filter);
  if (user.role === ROLES.CLINIC_ADMIN) return scoped;
  return { ...scoped, branchId: { $in: user.branchIds } };
}

// Same as scopeToClinic, and limits the query to the branch the user is working in now
// (the one chosen in the top bar). Use it for lists that belong to one branch, e.g. today's queue.
export function scopeToCurrentBranch(user, filter = {}) {
  const scoped = scopeToClinic(user, filter);
  if (!user.currentBranchId) {
    throw new Error("No branch is selected for this user.");
  }
  return { ...scoped, branchId: user.currentBranchId };
}
