import mongoose from "mongoose";
import tenantPlugin from "@/lib/db/tenant-plugin";
import { GENDERS } from "@/config/patient-options";

/**
 * Patient = a person registered at a clinic.
 * - Belongs to ONE clinic (tenant). branchId is the branch where they were registered.
 * - Patients are shared by all branches of the clinic.
 * - Patients are never deleted. "Archive" hides them (isActive:false) and keeps their history.
 */
const PatientSchema = new mongoose.Schema(
  {
    // Clinic-unique number shown to staff, e.g. "P-000123".
    patientNumber: { type: String, required: true },
    firstName: { type: String, required: true, trim: true, maxlength: 60 },
    lastName: { type: String, trim: true, maxlength: 60, default: "" },
    gender: { type: String, enum: GENDERS.map((g) => g.value), default: "unknown" },
    dateOfBirth: { type: Date },
    // true when only an age was typed, so the date of birth is a guess (1 January of the birth year).
    dobEstimated: { type: Boolean, default: false },
    phone: { type: String, trim: true, default: "" },
    // Digits of the phone number (last 10), used to find duplicates and to search.
    phoneKey: { type: String, default: "" },
    email: { type: String, trim: true, lowercase: true, default: "" },
    bloodGroup: { type: String, default: "" },
    address: {
      line1: String, line2: String, city: String, state: String, postalCode: String, country: String,
    },
    emergencyContact: { name: String, phone: String, relation: String },
    notes: { type: String, maxlength: 500, default: "" },

    // Medical background (V5). Visit-by-visit records (EMR) come in V8.
    medicalHistory: {
      allergies: [String],
      chronicConditions: [String],
      currentMedications: { type: String, default: "" },
      pastSurgeries: { type: String, default: "" },
      familyHistory: { type: String, default: "" },
      notes: { type: String, default: "" },
      updatedAt: Date,
      updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    },

    isActive: { type: Boolean, default: true },
    archivedAt: Date,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

// Adds clinicId (tenant) and branchId.
PatientSchema.plugin(tenantPlugin, { branchScoped: true });

PatientSchema.index({ clinicId: 1, patientNumber: 1 }, { unique: true });
PatientSchema.index({ clinicId: 1, phoneKey: 1 });
PatientSchema.index({ clinicId: 1, isActive: 1, createdAt: -1 });

export default mongoose.models.Patient || mongoose.model("Patient", PatientSchema);
