import mongoose from "mongoose";
import { LICENSE_STATUS } from "@/config/constants";
import tenantPlugin from "@/lib/db/tenant-plugin";

/**
 * License = a key the Super Admin gives to a clinic.
 * V3 creates, lists and revokes keys. Activating a key on a local install
 * (and checking it offline) is built in V14, so the activation fields are ready but unused.
 */
const LicenseSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, uppercase: true, trim: true },
    subscriptionId: { type: mongoose.Schema.Types.ObjectId, ref: "Subscription" },
    planId: { type: mongoose.Schema.Types.ObjectId, ref: "Plan" },
    status: { type: String, enum: Object.values(LICENSE_STATUS), default: LICENSE_STATUS.ACTIVE },
    // Limits are copied from the plan when the key is issued.
    maxBranches: { type: Number, default: 1 },
    maxUsers: { type: Number, default: 5 },
    expiresAt: { type: Date, required: true },
    notes: { type: String, trim: true, maxlength: 300 },
    issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    // Filled in by V14 (local activation).
    activatedAt: { type: Date },
    activatedDevice: { type: String },
  },
  { timestamps: true }
);

LicenseSchema.plugin(tenantPlugin);

export default mongoose.models.License || mongoose.model("License", LicenseSchema);
