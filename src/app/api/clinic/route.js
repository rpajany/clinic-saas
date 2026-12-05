import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, readJson } from "@/lib/api-handler";
import { parseProfileInput } from "@/lib/clinic/input";
import Clinic from "@/models/Clinic";

export const dynamic = "force-dynamic";

// PATCH /api/clinic  - update the clinic profile (name, contact, address, registration).
// The clinic is always the signed-in user's own clinic, never taken from the request.
export const PATCH = apiRoute(async ({ request, user }) => {
  const { value, error } = parseProfileInput(await readJson(request));
  if (error) throw new ApiError(error, 400);

  const clinic = await Clinic.findByIdAndUpdate(user.clinicId, value, { new: true }).lean();
  if (!clinic) throw new ApiError("Clinic not found.", 404);
  return ok({ clinic: { id: String(clinic._id), name: clinic.name } });
}, { permission: "clinic:update" });
