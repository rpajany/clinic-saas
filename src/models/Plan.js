import mongoose from "mongoose";

/**
 * Plan = a subscription package that the Super Admin offers to clinics.
 * Plans belong to the PLATFORM (not to a clinic), so they do not use the tenant plugin.
 * Plans are never deleted, only switched off (isActive:false), so history stays correct.
 */
const PlanSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    // Short fixed name used by the system, e.g. "trial", "basic". Cannot be changed later.
    code: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, trim: true, maxlength: 300, default: "" },
    isTrial: { type: Boolean, default: false },
    defaultDurationDays: { type: Number, default: 30, min: 1 },
    priceMonthly: { type: Number, default: 0, min: 0 },
    priceYearly: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: "INR", uppercase: true, trim: true },
    // Limits are checked with assertWithinLimit() (src/lib/subscription/limits.js).
    limits: {
      maxBranches: { type: Number, default: 1, min: 1 },
      maxUsers: { type: Number, default: 5, min: 1 },
    },
    features: [{ type: String, trim: true }],
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.models.Plan || mongoose.model("Plan", PlanSchema);
