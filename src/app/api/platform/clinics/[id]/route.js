import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, parseObjectId, readJson } from "@/lib/api-handler";
import { CLINIC_STATUS } from "@/config/constants";
import Clinic from "@/models/Clinic";

export const dynamic = "force-dynamic";

// PATCH /api/platform/clinics/:id   body: { status: "active" | "suspended" }
// A suspended clinic cannot sign in until it is activated again.
export const PATCH = apiRoute(async ({ request, params }) => {
  const id = parseObjectId(params.id, "clinic id");
  const body = await readJson(request);

  if (!Object.values(CLINIC_STATUS).includes(body.status)) {
    throw new ApiError("Status must be active or suspended.", 400);
  }
  const clinic = await Clinic.findByIdAndUpdate(id, { status: body.status }, { new: true }).lean();
  if (!clinic) throw new ApiError("Clinic not found.", 404);

  return ok({ clinic: { id: String(clinic._id), status: clinic.status } });
}, { permission: "platform:manage" });
