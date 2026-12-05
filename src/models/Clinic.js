import mongoose from "mongoose";
import { CLINIC_STATUS } from "@/config/constants";

// Postal address, used by both clinics and branches.
const AddressSchema = new mongoose.Schema(
  {
    line1: { type: String, trim: true, maxlength: 120 },
    line2: { type: String, trim: true, maxlength: 120 },
    city: { type: String, trim: true, maxlength: 60 },
    state: { type: String, trim: true, maxlength: 60 },
    postalCode: { type: String, trim: true, maxlength: 12 },
    country: { type: String, trim: true, maxlength: 60 },
  },
  { _id: false }
);

/**
 * Clinic = one tenant (one customer of the SaaS).
 * Subscription data lives in the Subscription model (V3).
 * Profile and settings are edited by the clinic admin (V4).
 */
const ClinicSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    // Short unique name used in links, e.g. "sunrise-family-clinic".
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    status: { type: String, enum: Object.values(CLINIC_STATUS), default: CLINIC_STATUS.ACTIVE },

    // --- Profile (V4) ---
    website: { type: String, trim: true, maxlength: 200 },
    registrationNumber: { type: String, trim: true, maxlength: 40 },
    taxNumber: { type: String, trim: true, maxlength: 40 },
    address: { type: AddressSchema, default: () => ({}) },

    // --- Settings (V4). No schema defaults on purpose: see mergeSettings() ---
    settings: {
      timezone: { type: String },
      currency: { type: String },
      workingDays: [{ type: String }],
      openTime: { type: String },
      closeTime: { type: String },
      slotMinutes: { type: Number },
      invoicePrefix: { type: String },
      taxPercent: { type: Number },
      reminderEnabled: { type: Boolean },
      reminderHoursBefore: { type: Number },
      reminderChannel: { type: String },
      printPaper: { type: String },
      printHeader: { type: String },
      prescriptionFooter: { type: String },
    },
  },
  { timestamps: true }
);

// "mongoose.models.Clinic ||" stops Next.js from re-creating the model on every reload.
export default mongoose.models.Clinic || mongoose.model("Clinic", ClinicSchema);
