import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, readJson } from "@/lib/api-handler";
import { parsePlanInput } from "@/lib/platform/plan-input";
import Plan from "@/models/Plan";

export const dynamic = "force-dynamic";

// POST /api/platform/plans  - create a new plan
export const POST = apiRoute(async ({ request }) => {
  const body = await readJson(request);
  const { value, error } = parsePlanInput(body, { creating: true });
  if (error) throw new ApiError(error, 400);

  if (await Plan.exists({ code: value.code })) {
    throw new ApiError("A plan with this code already exists.", 409);
  }
  const plan = await Plan.create(value);
  return ok({ plan: { id: String(plan._id), code: plan.code } }, 201);
}, { permission: "platform:manage" });
