import { ok } from "@/lib/api-response";
import { clearSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

// POST /api/auth/logout  - removes the login cookie.
export async function POST() {
  await clearSession();
  return ok({ signedOut: true });
}
