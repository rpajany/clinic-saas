import Clinic from "@/models/Clinic";
import Branch from "@/models/Branch";
import User from "@/models/User";
import Plan from "@/models/Plan";
import Subscription from "@/models/Subscription";
import License from "@/models/License";
import { ensureDefaultPlans } from "@/lib/subscription/service";
import { describeSubscription } from "@/lib/subscription/utils";
import { isObjectId } from "@/lib/validators";

// Turns database objects (ids, dates) into plain data that can be passed to screens.
export const plain = (value) => JSON.parse(JSON.stringify(value));

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Clinics list with plan, subscription status and user count. Shows the newest 200. */
export async function listClinics({ q = "", status = "" } = {}) {
  const filter = {};
  if (status === "active" || status === "suspended") filter.status = status;
  if (q.trim()) {
    const rx = new RegExp(escapeRegex(q.trim().slice(0, 60)), "i");
    filter.$or = [{ name: rx }, { email: rx }];
  }

  const clinics = await Clinic.find(filter).sort({ createdAt: -1 }).limit(200).lean();
  const ids = clinics.map((c) => c._id);

  const [latestSubs, userCounts, plans] = await Promise.all([
    Subscription.aggregate([
      { $match: { clinicId: { $in: ids } } },
      { $sort: { createdAt: -1 } },
      { $group: { _id: "$clinicId", doc: { $first: "$$ROOT" } } },
    ]),
    User.aggregate([
      { $match: { clinicId: { $in: ids } } },
      { $group: { _id: "$clinicId", count: { $sum: 1 } } },
    ]),
    Plan.find().lean(),
  ]);

  const planMap = new Map(plans.map((p) => [String(p._id), p]));
  const subMap = new Map(latestSubs.map((s) => [String(s._id), s.doc]));
  const userMap = new Map(userCounts.map((u) => [String(u._id), u.count]));

  return plain(
    clinics.map((clinic) => {
      const sub = subMap.get(String(clinic._id));
      const info = sub ? describeSubscription(sub, planMap.get(String(sub.planId))) : null;
      return {
        id: String(clinic._id),
        name: clinic.name,
        email: clinic.email || "",
        status: clinic.status,
        createdAt: clinic.createdAt,
        planName: info?.planName || null,
        subscriptionStatus: info?.status || "none",
        endsAt: info?.endsAt || null,
        userCount: userMap.get(String(clinic._id)) || 0,
      };
    })
  );
}

/** Everything the clinic detail page needs. Returns null if the clinic does not exist. */
export async function getClinicDetail(id) {
  if (!isObjectId(id)) return null;
  const clinic = await Clinic.findById(id).lean();
  if (!clinic) return null;

  const [subs, licenses, users, branchCount, plans] = await Promise.all([
    Subscription.find({ clinicId: id }).sort({ createdAt: -1 }).limit(10).lean(),
    License.find({ clinicId: id }).sort({ createdAt: -1 }).lean(),
    User.find({ clinicId: id }).select("name email role isActive lastLoginAt").sort({ createdAt: 1 }).lean(),
    Branch.countDocuments({ clinicId: id }),
    Plan.find().sort({ sortOrder: 1 }).lean(),
  ]);

  const planMap = new Map(plans.map((p) => [String(p._id), p]));
  const history = subs.map((s) => describeSubscription(s, planMap.get(String(s.planId))));
  const now = new Date();

  return plain({
    clinic: {
      id: String(clinic._id),
      name: clinic.name,
      slug: clinic.slug,
      email: clinic.email || "",
      phone: clinic.phone || "",
      status: clinic.status,
      createdAt: clinic.createdAt,
    },
    current: history[0] || null,
    history,
    licenses: licenses.map((l) => ({
      id: String(l._id),
      key: l.key,
      status: l.status === "revoked" ? "revoked" : new Date(l.expiresAt) < now ? "expired" : "active",
      expiresAt: l.expiresAt,
      maxBranches: l.maxBranches,
      maxUsers: l.maxUsers,
      notes: l.notes || "",
      createdAt: l.createdAt,
    })),
    users,
    branchCount,
    plans: plans.map((p) => ({
      id: String(p._id), name: p.name, code: p.code, isTrial: p.isTrial, isActive: p.isActive,
      defaultDurationDays: p.defaultDurationDays,
    })),
  });
}

/** All plans for the Plans page. */
export async function listPlans() {
  await ensureDefaultPlans();
  const plans = await Plan.find().sort({ sortOrder: 1, createdAt: 1 }).lean();
  return plain(
    plans.map((p) => ({
      id: String(p._id),
      code: p.code,
      name: p.name,
      description: p.description || "",
      isTrial: p.isTrial,
      isActive: p.isActive,
      currency: p.currency,
      priceMonthly: p.priceMonthly,
      priceYearly: p.priceYearly,
      maxBranches: p.limits?.maxBranches ?? 1,
      maxUsers: p.limits?.maxUsers ?? 1,
      defaultDurationDays: p.defaultDurationDays,
      sortOrder: p.sortOrder,
      features: p.features || [],
    }))
  );
}
