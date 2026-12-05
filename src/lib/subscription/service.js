import Plan from "@/models/Plan";
import Clinic from "@/models/Clinic";
import Subscription from "@/models/Subscription";
import License from "@/models/License";
import { DEFAULT_PLANS } from "@/lib/subscription/default-plans";
import { addDays, daysLeft, describeSubscription, effectiveStatus } from "@/lib/subscription/utils";

/** Creates the standard plans if they do not exist yet. Existing plans are never changed. */
export async function ensureDefaultPlans() {
  const codes = DEFAULT_PLANS.map((p) => p.code);
  const have = await Plan.countDocuments({ code: { $in: codes } });
  if (have === codes.length) return;

  await Plan.bulkWrite(
    DEFAULT_PLANS.map((plan) => ({
      updateOne: { filter: { code: plan.code }, update: { $setOnInsert: plan }, upsert: true },
    }))
  );
}

/**
 * Gives a clinic its free trial if it has no subscription yet.
 * Used when a clinic registers, and for clinics created before V3 (they get a trial on first sign in).
 */
export async function ensureTrialSubscription(clinicId) {
  const existing = await Subscription.findOne({ clinicId }).lean();
  if (existing) return existing;

  await ensureDefaultPlans();
  const plan = await Plan.findOne({ code: "trial" }).lean();
  const now = new Date();
  return Subscription.create({
    clinicId,
    planId: plan._id,
    status: "trial",
    billingCycle: "trial",
    startsAt: now,
    endsAt: addDays(now, plan.defaultDurationDays || 14),
  });
}

/** Current subscription of a clinic as a simple object (see describeSubscription). */
export async function getSubscriptionState(clinicId) {
  await ensureTrialSubscription(clinicId);
  const subscription = await Subscription.findOne({ clinicId }).sort({ createdAt: -1 }).lean();
  const plan = await Plan.findById(subscription.planId).lean();
  return describeSubscription(subscription, plan);
}

/**
 * Starts a new subscription period for a clinic.
 * extend:true adds the days after the current end date (if it is still in the future).
 * Active license keys are updated so their expiry and limits match.
 */
export async function assignSubscription({ clinicId, plan, days, billingCycle, extend, notes, userId }) {
  const now = new Date();
  const current = await Subscription.findOne({ clinicId }).sort({ createdAt: -1 }).lean();

  let base = now;
  if (extend && current && current.status !== "cancelled" && new Date(current.endsAt) > now) {
    base = new Date(current.endsAt);
  }

  const subscription = await Subscription.create({
    clinicId,
    planId: plan._id,
    status: plan.isTrial ? "trial" : "active",
    billingCycle: plan.isTrial ? "trial" : billingCycle,
    startsAt: now,
    endsAt: addDays(base, days),
    notes,
    createdBy: userId,
  });

  await License.updateMany(
    { clinicId, status: "active" },
    { expiresAt: subscription.endsAt, maxBranches: plan.limits.maxBranches, maxUsers: plan.limits.maxUsers, subscriptionId: subscription._id, planId: plan._id }
  );

  return subscription;
}

/** Numbers for the Super Admin dashboard. */
export async function getPlatformStats() {
  const now = new Date();
  const [totalClinics, suspendedClinics, latest] = await Promise.all([
    Clinic.countDocuments(),
    Clinic.countDocuments({ status: "suspended" }),
    Subscription.aggregate([
      { $sort: { createdAt: -1 } },
      { $group: { _id: "$clinicId", doc: { $first: "$$ROOT" } } },
    ]),
  ]);

  let trials = 0, active = 0, expired = 0, expiringSoon = 0;
  for (const { doc } of latest) {
    const status = effectiveStatus(doc, now);
    if (status === "trial") trials++;
    else if (status === "active") active++;
    else expired++; // expired or cancelled
    if ((status === "trial" || status === "active") && daysLeft(doc.endsAt, now) <= 7) expiringSoon++;
  }

  return {
    totalClinics,
    suspendedClinics,
    activeSubscriptions: active,
    trials,
    expired,
    expiringSoon,
    withoutSubscription: Math.max(0, totalClinics - latest.length),
  };
}
