import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, readJson } from "@/lib/api-handler";
import { hashPassword, verifyPassword } from "@/lib/auth/password.mjs";
import { createSession } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/rate-limit";
import { passwordProblem } from "@/lib/validators";
import User from "@/models/User";

export const dynamic = "force-dynamic";

/**
 * POST /api/account/password   body: { currentPassword, newPassword }
 * Changes your own password. Your other logins (other browsers or devices) are signed out,
 * and this browser gets a fresh login.
 */
export const POST = apiRoute(async ({ request, user }) => {
  const body = await readJson(request);
  const currentPassword = String(body.currentPassword ?? "");
  const newPassword = String(body.newPassword ?? "");

  const limit = checkRateLimit(`password:${user.id}`, { limit: 10, windowMs: 15 * 60 * 1000 });
  if (!limit.allowed) throw new ApiError("Too many attempts. Try again later.", 429);

  const problem = passwordProblem(newPassword);
  if (problem) throw new ApiError(problem, 400);
  if (newPassword === currentPassword) throw new ApiError("The new password must be different from the current one.", 400);

  const account = await User.findById(user.id).select("+passwordHash");
  if (!account || !(await verifyPassword(currentPassword, account.passwordHash))) {
    // 400, not 401: the user IS signed in, they just typed the wrong current password.
    throw new ApiError("Your current password is not correct.", 400);
  }

  account.passwordHash = await hashPassword(newPassword);
  account.mustChangePassword = false;
  account.sessionVersion = (account.sessionVersion || 0) + 1;
  account.passwordChangedAt = new Date();
  await account.save();

  await createSession(account); // new login for this browser
  return ok({ changed: true });
}, { allowExpired: true, allowPasswordChange: true });
