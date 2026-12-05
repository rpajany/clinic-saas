import mongoose from "mongoose";
import { SUBSCRIPTION_STATUS, BILLING_CYCLES } from "@/config/constants";
import tenantPlugin from "@/lib/db/tenant-plugin";

/**
 * Subscription = one period of a clinic using one plan.
 * A clinic can have many over time; the NEWEST one is the current subscription.
 * "Expired" is not stored: it is worked out when endsAt is in the past.
 */
const SubscriptionSchema = new mongoose.Schema(
  {
    planId: { type: mongoose.Schema.Types.ObjectId, ref: "Plan", required: true },
    status: { type: String, enum: Object.values(SUBSCRIPTION_STATUS), default: SUBSCRIPTION_STATUS.ACTIVE },
    billingCycle: { type: String, enum: ["trial", ...BILLING_CYCLES], default: "custom" },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    notes: { type: String, trim: true, maxlength: 300 },
    cancelledAt: { type: Date },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

SubscriptionSchema.plugin(tenantPlugin);
SubscriptionSchema.index({ clinicId: 1, createdAt: -1 });

export default mongoose.models.Subscription || mongoose.model("Subscription", SubscriptionSchema);
