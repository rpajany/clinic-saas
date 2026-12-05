import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, readJson } from "@/lib/api-handler";
import { cleanText } from "@/lib/validators";
import User from "@/models/User";

export const dynamic = "force-dynamic";

// PATCH /api/account  - change your own display name.
export const PATCH = apiRoute(async ({ request, user }) => {
  const name = cleanText((await readJson(request)).name, 80);
  if (name.length < 2) throw new ApiError("Enter your full name.", 400);
  await User.updateOne({ _id: user.id }, { name });
  return ok({ name });
}, { allowExpired: true, allowPasswordChange: true });
