import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, parseObjectId } from "@/lib/api-handler";
import { hashPassword } from "@/lib/auth/password.mjs";
import { canManageTarget } from "@/lib/staff/rules";
import { generateTempPassword } from "@/lib/staff/temp-password";
import { scopeToClinic } from "@/lib/tenant/scope";
import User from "@/models/User";

export const dynamic = "force-dynamic";

/**
 * POST /api/staff/:id/password  - reset someone's password.
 * A new temporary password is made and returned once. All of that person's logins stop working,
 * and they must choose their own password at the next sign in.
 * (You change your OWN password from the account page.)
 */
export const POST = apiRoute(async ({ user, params }) => {
  const id = parseObjectId(params.id, "staff id");

  const target = await User.findOne(scopeToClinic(user, { _id: id }));
  if (!target) throw new ApiError("Staff member not found.", 404);
  if (!canManageTarget(user, target)) throw new ApiError("You cannot manage this user.", 403);
  if (String(target._id) === user.id) throw new ApiError("Change your own password from My account.", 409);

  const temporaryPassword = generateTempPassword();
  target.passwordHash = await hashPassword(temporaryPassword);
  target.mustChangePassword = true;
  target.sessionVersion = (target.sessionVersion || 0) + 1; // ends their current logins
  target.passwordChangedAt = new Date();
  await target.save();

  return ok({ temporaryPassword });
}, { permission: "users:update" });
