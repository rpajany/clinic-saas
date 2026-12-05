/**
 * Small pure helpers for subscriptions (no database inside, easy to test).
 */
export const DAY_MS = 24 * 60 * 60 * 1000;

export function addDays(date, days) {
  return new Date(new Date(date).getTime() + days * DAY_MS);
}

// Whole days left until endsAt (negative when already past).
export function daysLeft(endsAt, now = new Date()) {
  return Math.ceil((new Date(endsAt).getTime() - now.getTime()) / DAY_MS);
}

// Real status right now: "trial" | "active" | "expired" | "cancelled" | "none"
export function effectiveStatus(subscription, now = new Date()) {
  if (!subscription) return "none";
  if (subscription.status === "cancelled") return "cancelled";
  if (new Date(subscription.endsAt).getTime() < now.getTime()) return "expired";
  return subscription.status;
}

// Turns a subscription + its plan into a simple object for screens and permission checks.
// isBlocked = true means the clinic may not use the system until it is renewed.
export function describeSubscription(subscription, plan, now = new Date()) {
  if (!subscription) return null;
  const status = effectiveStatus(subscription, now);
  return {
    id: String(subscription._id),
    status,
    isBlocked: status === "expired" || status === "cancelled",
    planId: String(subscription.planId),
    planName: plan?.name || "Unknown plan",
    planCode: plan?.code || null,
    billingCycle: subscription.billingCycle,
    startsAt: subscription.startsAt,
    endsAt: subscription.endsAt,
    daysLeft: daysLeft(subscription.endsAt, now),
    limits: {
      maxBranches: plan?.limits?.maxBranches ?? 1,
      maxUsers: plan?.limits?.maxUsers ?? 1,
    },
  };
}
