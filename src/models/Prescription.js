import mongoose from "mongoose";
import tenantPlugin from "@/lib/db/tenant-plugin";
import { PRESCRIPTION_STATUS } from "@/config/prescription-options";

/**
 * Prescription = the medicines a doctor prescribes after a consultation.
 * - "draft": being written; only its doctor can see and change it; it has no number yet.
 * - "issued": locked, has a clinic number (RX-000123) and a snapshot of the clinic, doctor and patient
 *   details as they were that day, so a reprint is always identical.
 * - "cancelled": an issued (or draft) prescription withdrawn with a reason. It stays in the record, marked cancelled.
 * A mistake in an issued prescription is fixed by cancelling it and issuing a new one.
 */
const PrescriptionSchema = new mongoose.Schema(
  {
    consultationId: { type: mongoose.Schema.Types.ObjectId, ref: "Consultation", required: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: Object.values(PRESCRIPTION_STATUS), default: PRESCRIPTION_STATUS.DRAFT },

    prescriptionNumber: { type: String },  // "RX-000123", given when issued
    date: { type: String },                // clinic-local date it was issued, "2026-12-05"
    issuedAt: Date,

    items: [
      {
        _id: false,
        name: { type: String, required: true },
        strength: String,
        form: String,
        dose: String,
        frequency: String,
        frequencyText: String,
        durationValue: Number,
        durationUnit: String,
        timing: String,
        instructions: String,
      },
    ],
    notes: { type: String, default: "" },

    // Allergy reminders that the doctor looked at and chose to go ahead with.
    allergyAcknowledged: { conflicts: [Object], by: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, at: Date },

    // Details as they were on the day of issue (see src/lib/prescriptions/snapshot.js).
    snapshot: { type: mongoose.Schema.Types.Mixed },
    followUp: { date: String, note: String },

    cancelledAt: Date,
    cancelReason: String,
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true, minimize: false }
);

PrescriptionSchema.plugin(tenantPlugin, { branchScoped: true });

// A number belongs to one prescription only (drafts have no number, so they are left out of the rule).
PrescriptionSchema.index({ clinicId: 1, prescriptionNumber: 1 }, { unique: true, partialFilterExpression: { prescriptionNumber: { $type: "string" } } });
PrescriptionSchema.index({ clinicId: 1, consultationId: 1 });
PrescriptionSchema.index({ clinicId: 1, patientId: 1, createdAt: -1 });
PrescriptionSchema.index({ clinicId: 1, doctorId: 1, status: 1, createdAt: -1 });

export default mongoose.models.Prescription || mongoose.model("Prescription", PrescriptionSchema);
