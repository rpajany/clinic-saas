import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, readJson } from "@/lib/api-handler";
import { parseSettingsInput } from "@/lib/clinic/input";
import Clinic from "@/models/Clinic";

export const dynamic = "force-dynamic";

// PATCH /api/clinic/settings  - update time zone, currency, working hours, slots, invoice prefix, tax.
export const PATCH = apiRoute(async ({ request, user }) => {
  const { value, error } = parseSettingsInput(await readJson(request));
  if (error) throw new ApiError(error, 400);

  const clinic = await Clinic.findByIdAndUpdate(user.clinicId, { settings: value }, { new: true }).lean();
  if (!clinic) throw new ApiError("Clinic not found.", 404);
  return ok({ saved: true });
}, { permission: "settings:update" });
