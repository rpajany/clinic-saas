import { fail } from "@/lib/api-response";
import { connectDB } from "@/lib/db/connect";
import { getCurrentUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { isObjectId } from "@/lib/validators";

/**
 * Wrapper for API routes. It handles the repeated work:
 *   - connects to the database
 *   - checks the user is signed in (unless auth:false)
 *   - checks the role permission (if "permission" is given)
 *   - blocks clinics whose subscription has expired (unless allowExpired:true)
 *   - blocks users who must change their password first (unless allowPasswordChange:true)
 *   - turns errors into clean JSON answers
 *
 * Example:
 *   export const GET = apiRoute(async ({ user }) => {
 *     return ok(await Patient.find(scopeToClinic(user)));
 *   }, { permission: "patients:view" });
 */
export class ApiError extends Error {
  // "extra" is optional data sent back with the error, e.g. { code: "duplicate" }.
  constructor(message, status = 400, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

// Reads the JSON body safely.
export async function readJson(request) {
  try {
    const body = await request.json();
    return body && typeof body === "object" ? body : {};
  } catch {
    throw new ApiError("The request body is not valid JSON.", 400);
  }
}

// Makes sure an id from the URL looks like a real MongoDB id.
export function parseObjectId(value, label = "id") {
  if (!isObjectId(value)) throw new ApiError(`Invalid ${label}.`, 400);
  return String(value);
}

export function apiRoute(handler, options = {}) {
  const { auth = true, permission, allowExpired = false, allowPasswordChange = false } = options;

  return async function route(request, routeContext) {
    try {
      await connectDB();

      let user = null;
      if (auth) {
        user = await getCurrentUser();
        if (!user) throw new ApiError("Please sign in to continue.", 401);
        // An admin gave this user a temporary password: only the password change itself is allowed.
        if (user.mustChangePassword && !allowPasswordChange) {
          throw new ApiError("You must change your password before continuing.", 403, { code: "password_change_required" });
        }
        if (permission && !can(user.role, permission)) {
          throw new ApiError("You do not have permission to do this.", 403);
        }
        // Clinic users cannot work while the subscription is expired or cancelled.
        if (user.clinicId && user.subscription?.isBlocked && !allowExpired) {
          throw new ApiError("Your subscription has expired. Please contact support to renew.", 402);
        }
      }

      // In Next.js 15 route params are a Promise.
      const params = routeContext?.params ? await routeContext.params : {};
      return await handler({ request, user, params });
    } catch (error) {
      if (error instanceof ApiError) return fail(error.message, error.status, error.extra);
      if (error?.code === 11000) return fail("This record already exists.", 409);
      // A missing .env value (for example MONGODB_URI) is a setup problem, not a user mistake.
      if (String(error?.message).startsWith("Missing environment variable")) {
        console.error("Setup error:", error.message);
        return fail("The server is not configured yet. Check the .env settings.", 503);
      }
      console.error("API error:", error);
      return fail("Something went wrong on the server.", 500);
    }
  };
}
