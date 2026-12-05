import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, parseObjectId, readJson } from "@/lib/api-handler";
import { LICENSE_STATUS } from "@/config/constants";
import License from "@/models/License";

export const dynamic = "force-dynamic";

// PATCH /api/platform/licenses/:id   body: { status: "active" | "revoked" }
export const PATCH = apiRoute(async ({ request, params }) => {
  const id = parseObjectId(params.id, "license id");
  const body = await readJson(request);

  if (!Object.values(LICENSE_STATUS).includes(body.status)) {
    throw new ApiError("Status must be active or revoked.", 400);
  }
  const license = await License.findByIdAndUpdate(id, { status: body.status }, { new: true }).lean();
  if (!license) throw new ApiError("License not found.", 404);

  return ok({ license: { id: String(license._id), status: license.status } });
}, { permission: "platform:manage" });
