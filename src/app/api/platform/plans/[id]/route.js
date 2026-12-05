import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, parseObjectId, readJson } from "@/lib/api-handler";
import { parsePlanInput } from "@/lib/platform/plan-input";
import Plan from "@/models/Plan";

export const dynamic = "force-dynamic";

// PATCH /api/platform/plans/:id  - edit a plan (the code never changes).
// Clinics on this plan follow the new limits straight away.
export const PATCH = apiRoute(async ({ request, params }) => {
  const id = parseObjectId(params.id, "plan id");
  const body = await readJson(request);
  const { value, error } = parsePlanInput(body);
  if (error) throw new ApiError(error, 400);

  const plan = await Plan.findByIdAndUpdate(id, value, { new: true }).lean();
  if (!plan) throw new ApiError("Plan not found.", 404);
  return ok({ plan: { id: String(plan._id), code: plan.code } });
}, { permission: "platform:manage" });
