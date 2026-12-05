import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, parseObjectId, readJson } from "@/lib/api-handler";
import { BILLING_CYCLES } from "@/config/constants";
import { assignSubscription } from "@/lib/subscription/service";
import { isObjectId, cleanText } from "@/lib/validators";
import Clinic from "@/models/Clinic";
import Plan from "@/models/Plan";
import Subscription from "@/models/Subscription";

export const dynamic = "force-dynamic";

/**
 * POST /api/platform/clinics/:id/subscription
 * body: { planId, days, billingCycle?, extend?, notes? }
 * Starts a new subscription period (or extends the current one when extend is true).
 */
export const POST = apiRoute(async ({ request, user, params }) => {
  const clinicId = parseObjectId(params.id, "clinic id");
  const body = await readJson(request);

  if (!(await Clinic.exists({ _id: clinicId }))) throw new ApiError("Clinic not found.", 404);

  if (!isObjectId(body.planId)) throw new ApiError("Choose a plan.", 400);
  const plan = await Plan.findById(body.planId);
  if (!plan) throw new ApiError("Plan not found.", 404);
  if (!plan.isActive) throw new ApiError("This plan is switched off. Activate it first.", 400);

  const days = Number(body.days);
  if (!Number.isInteger(days) || days < 1 || days > 3650) {
    throw new ApiError("Days must be a whole number from 1 to 3650.", 400);
  }
  const billingCycle = BILLING_CYCLES.includes(body.billingCycle) ? body.billingCycle : "custom";

  const subscription = await assignSubscription({
    clinicId,
    plan,
    days,
    billingCycle,
    extend: body.extend === true,
    notes: cleanText(body.notes, 300),
    userId: user.id,
  });

  return ok({ subscription: { id: String(subscription._id), endsAt: subscription.endsAt } }, 201);
}, { permission: "platform:manage" });

/**
 * PATCH /api/platform/clinics/:id/subscription   body: { action: "cancel" }
 * Cancels the current subscription. The clinic is blocked until a new one is assigned.
 */
export const PATCH = apiRoute(async ({ request, params }) => {
  const clinicId = parseObjectId(params.id, "clinic id");
  const body = await readJson(request);
  if (body.action !== "cancel") throw new ApiError("Unknown action.", 400);

  const current = await Subscription.findOne({ clinicId }).sort({ createdAt: -1 });
  if (!current) throw new ApiError("This clinic has no subscription.", 404);

  current.status = "cancelled";
  current.cancelledAt = new Date();
  await current.save();
  return ok({ cancelled: true });
}, { permission: "platform:manage" });
