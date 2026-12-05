import mongoose from "mongoose";
import tenantPlugin from "@/lib/db/tenant-plugin";

/**
 * Branch = one location of a clinic.
 * Every clinic gets a "Main Branch" when it registers (V2).
 * The clinic admin can add and edit branches within the plan limit (V4).
 * Branches are never deleted, only switched off (isActive:false).
 */
const BranchSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    code: { type: String, trim: true, uppercase: true, maxlength: 12 },
    isMain: { type: Boolean, default: false },
    phone: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    address: {
      line1: { type: String, trim: true, maxlength: 120 },
      line2: { type: String, trim: true, maxlength: 120 },
      city: { type: String, trim: true, maxlength: 60 },
      state: { type: String, trim: true, maxlength: 60 },
      postalCode: { type: String, trim: true, maxlength: 12 },
      country: { type: String, trim: true, maxlength: 60 },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Adds clinicId (the tenant) and the Branch.forClinic() helper.
BranchSchema.plugin(tenantPlugin);

// A branch code must be unique INSIDE one clinic (two clinics may both use "MAIN").
BranchSchema.index(
  { clinicId: 1, code: 1 },
  { unique: true, partialFilterExpression: { code: { $type: "string" } } }
);

export default mongoose.models.Branch || mongoose.model("Branch", BranchSchema);
