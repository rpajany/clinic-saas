import mongoose from "mongoose";
import tenantPlugin from "@/lib/db/tenant-plugin";

/**
 * DoctorProfile = the professional details and weekly schedule of a user whose role is "doctor".
 * One profile per doctor (linked by userId). Appointments (V7) use the schedule and leaves.
 * A doctor who never signs in (a visiting consultant) is simply a user whose password nobody was given.
 */
const DoctorProfileSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    specialty: { type: String, trim: true, maxlength: 80, default: "" },
    qualifications: { type: String, trim: true, maxlength: 120, default: "" },
    registrationNumber: { type: String, trim: true, maxlength: 40, default: "" },
    experienceYears: { type: Number, min: 0, max: 80 },
    // Fee per consultation, in the clinic's currency (used by billing in V10).
    consultationFee: { type: Number, default: 0, min: 0 },
    bio: { type: String, maxlength: 500, default: "" },
    isAcceptingAppointments: { type: Boolean, default: true },
    // Minutes per appointment for this doctor. Empty means "use the clinic setting".
    slotMinutes: { type: Number, min: 5, max: 120 },

    // Weekly working blocks, for example Monday 09:00-13:00 at one branch.
    schedule: [
      {
        _id: false,
        branchId: { type: mongoose.Schema.Types.ObjectId, ref: "Branch", required: true },
        day: { type: String, required: true },
        start: { type: String, required: true },
        end: { type: String, required: true },
      },
    ],
    // Days off (whole days), dates written as YYYY-MM-DD.
    leaves: [{ _id: false, from: String, to: String, reason: { type: String, default: "" } }],
  },
  { timestamps: true }
);

DoctorProfileSchema.plugin(tenantPlugin);
DoctorProfileSchema.index({ clinicId: 1, userId: 1 }, { unique: true });

export default mongoose.models.DoctorProfile || mongoose.model("DoctorProfile", DoctorProfileSchema);
