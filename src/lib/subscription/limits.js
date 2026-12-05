import { ApiError } from "@/lib/api-handler";

/**
 * Plan limits. Call this BEFORE creating a branch or a user (V4 and V6 use it):
 *
 *   const count = await Branch.countDocuments({ clinicId: user.clinicId });
 *   assertWithinLimit(user, "branches", count);   // throws if the plan is full
 */
const LIMIT_KEYS = {
  branches: { field: "maxBranches", label: "branches" },
  users: { field: "maxUsers", label: "users" },
};

export function assertWithinLimit(user, kind, currentCount) {
  const rule = LIMIT_KEYS[kind];
  if (!rule) throw new Error(`Unknown limit: ${kind}`);

  const max = user?.subscription?.limits?.[rule.field];
  if (max !== undefined && currentCount >= max) {
    throw new ApiError(
      `Your ${user.subscription.planName} plan allows up to ${max} ${rule.label}. Upgrade your plan to add more.`,
      403
    );
  }
}
