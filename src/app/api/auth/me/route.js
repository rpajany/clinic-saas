import { ok } from "@/lib/api-response";
import { apiRoute } from "@/lib/api-handler";

export const dynamic = "force-dynamic";

// GET /api/auth/me  - who am I? (returns 401 if not signed in)
// allowExpired: an expired clinic can still see who it is and why it is blocked.
export const GET = apiRoute(async ({ user }) => ok({ user }), { allowExpired: true, allowPasswordChange: true });
