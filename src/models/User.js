import mongoose from "mongoose";
import { ROLES } from "@/config/constants";
import tenantPlugin from "@/lib/db/tenant-plugin";

/**
 * User = anyone who can sign in (Super Admin, clinic admin, doctor, ...).
 * - Super Admin has NO clinic.
 * - Every other user belongs to exactly one clinic and to one or more branches.
 * Email is unique across the whole platform so sign in needs only email + password.
 */
const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select:false keeps the hash out of normal queries. Ask for it only when signing in.
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: Object.values(ROLES), required: true },
    // Branches this user may work in (used from V4 onwards).
    branchIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Branch" }],
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date },
    // true after an admin created the account or reset the password: the user must choose a new one.
    mustChangePassword: { type: Boolean, default: false },
    // Goes up by 1 whenever the password changes. Old login cookies carry the old number and stop working.
    sessionVersion: { type: Number, default: 0 },
    passwordChangedAt: { type: Date },
  },
  { timestamps: true }
);

// clinicRequired:false because the Super Admin has no clinic (checked below).
UserSchema.plugin(tenantPlugin, { clinicRequired: false });

// Everyone except the Super Admin must belong to a clinic.
UserSchema.pre("validate", function () {
  if (this.role !== ROLES.SUPER_ADMIN && !this.clinicId) {
    this.invalidate("clinicId", "Clinic is required for this role.");
  }
});

// Safe version of a user to send to the browser (never includes the password hash).
export function userToPublic(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    clinicId: user.clinicId ? String(user.clinicId) : null,
  };
}

export default mongoose.models.User || mongoose.model("User", UserSchema);
