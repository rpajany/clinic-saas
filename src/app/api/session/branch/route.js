import { cookies } from "next/headers";
import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, readJson } from "@/lib/api-handler";
import { env } from "@/config/env";

export const dynamic = "force-dynamic";

// POST /api/session/branch   body: { branchId }
// Remembers which branch the user is working in. Only branches the user may use are accepted.
export const POST = apiRoute(async ({ request, user }) => {
  const body = await readJson(request);
  const branch = user.branches.find((b) => b.id === String(body.branchId));
  if (!branch) throw new ApiError("You cannot work in this branch.", 403);

  const store = await cookies();
  store.set(env.branchCookieName, branch.id, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: "lax",
    path: "/",
    maxAge: env.sessionMaxAgeSeconds,
  });
  return ok({ branchId: branch.id });
});
