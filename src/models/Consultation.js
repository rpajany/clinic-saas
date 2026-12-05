import mongoose from "mongoose";
import tenantPlugin from "@/lib/db/tenant-plugin";
import { CONSULTATION_STATUS, DIAGNOSIS_KINDS } from "@/config/consultation-options";

/**
 * Consultation = the doctor's record of one visit (one per appointment).
 * - "draft" can be edited by its doctor. "finalized" is locked: only dated notes (addenda) can be added.
 * - It keeps its own copy of the template it used, so later template edits never change old records.
 */
const Number0 = { type: Number, default: null };

const ConsultationSchema = new mongoose.Schema(
  {
    appointmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Appointment", required: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true }, // the visit date, "2026-12-05"
    status: { type: String, enum: Object.values(CONSULTATION_STATUS), default: CONSULTATION_STATUS.DRAFT },

    vitals: {
      temperatureC: Number0, pulse: Number0, bpSystolic: Number0, bpDiastolic: Number0,
      respiratoryRate: Number0, spo2: Number0, weightKg: Number0, heightCm: Number0, bmi: Number0,
      notes: { type: String, default: "" },
      recordedAt: Date,
    },

    complaint: { type: String, default: "" },
    historyOfIllness: { type: String, default: "" },
    examination: { type: String, default: "" },
    diagnoses: [
      {
        _id: false,
        name: { type: String, required: true },
        code: { type: String, default: "" },
        kind: { type: String, enum: DIAGNOSIS_KINDS.map((k) => k.value), default: "primary" },
      },
    ],
    plan: { type: String, default: "" },
    advice: { type: String, default: "" },
    followUpDate: { type: String, default: "" },
    followUpNote: { type: String, default: "" },

    // The template used (a copy) and the answers typed into its fields.
    template: {
      templateId: { type: mongoose.Schema.Types.ObjectId, ref: "ConsultationTemplate" },
      name: String,
      fields: [{ _id: false, key: String, label: String, type: String, unit: String, options: [String] }],
    },
    templateValues: { type: mongoose.Schema.Types.Mixed, default: {} },

    finalizedAt: Date,
    finalizedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    // Notes added after finalizing. Only ever added to the end.
    addenda: [{ _id: false, text: String, by: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, byName: String, at: Date }],

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true, minimize: false }
);

ConsultationSchema.plugin(tenantPlugin, { branchScoped: true });

// One consultation per appointment.
ConsultationSchema.index({ clinicId: 1, appointmentId: 1 }, { unique: true });
ConsultationSchema.index({ clinicId: 1, patientId: 1, date: -1 });
ConsultationSchema.index({ clinicId: 1, doctorId: 1, status: 1, date: -1 });

export default mongoose.models.Consultation || mongoose.model("Consultation", ConsultationSchema);
