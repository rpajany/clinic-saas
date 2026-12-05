import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, parseObjectId, readJson } from "@/lib/api-handler";
import { generateLicenseKey } from "@/lib/subscription/license-key";
import { effectiveStatus } from "@/lib/subscription/utils";
import { cleanText } from "@/lib/validators";
import Clinic from "@/models/Clinic";
import Plan from "@/models/Plan";
import Subscription from "@/models/Subscription";
import License from "@/models/License";

export const dynamic = "force-dynamic";

/**
 * POST /api/platform/clinics/:id/licenses   body: { notes? }
 * Issues a new license key for the clinic's CURRENT subscription.
 * The key expires with the subscription and carries the plan's limits.
 */
export const POST = apiRoute(async ({ request, user, params }) => {
  const clinicId = parseObjectId(params.id, "clinic id");
  const body = await readJson(request);

  if (!(await Clinic.exists({ _id: clinicId }))) throw new ApiError("Clinic not found.", 404);

  const subscription = await Subscription.findOne({ clinicId }).sort({ createdAt: -1 }).lean();
  if (!subscription) throw new ApiError("Assign a subscription before issuing a license.", 409);
  const status = effectiveStatus(subscription);
  if (status === "expired" || status === "cancelled") {
    throw new ApiError("The subscription is not active. Assign or extend it first.", 409);
  }
  const plan = await Plan.findById(subscription.planId).lean();

  // Random keys almost never repeat; if one does, try again.
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const license = await License.create({
        clinicId,
        key: generateLicenseKey(),
        subscriptionId: subscription._id,
        planId: subscription.planId,
        maxBranches: plan?.limits?.maxBranches ?? 1,
        maxUsers: plan?.limits?.maxUsers ?? 1,
        expiresAt: subscription.endsAt,
        notes: cleanText(body.notes, 300),
        issuedBy: user.id,
      });
      return ok({ license: { id: String(license._id), key: license.key } }, 201);
    } catch (error) {
      if (error?.code === 11000) continue;
      throw error;
    }
  }
  throw new ApiError("Could not generate a unique key. Please try again.", 500);
}, { permission: "platform:manage" });
