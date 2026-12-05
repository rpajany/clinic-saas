import mongoose from "mongoose";
import tenantPlugin from "@/lib/db/tenant-plugin";
import { APPOINTMENT_STATUS, APPOINTMENT_TYPES } from "@/config/appointment-options";

/**
 * Appointment = one visit of one patient to one doctor at one branch.
 * - "scheduled" visits have a time slot. "walk_in" visits have no slot: they join the queue at once.
 * - date and startTime are the clinic's LOCAL date and time (see src/lib/appointments/time.js).
 * - tokenNumber is the patient's place in that doctor's queue for the day. It is given at check-in.
 * - slotKey stops two active bookings from taking the same doctor, date and time.
 *   It is removed when the appointment is cancelled so the slot becomes free again.
 */
const AppointmentSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true },       // "2026-12-05"
    startTime: { type: String, required: true },  // "09:30"
    endTime: { type: String },                    // "09:45" (scheduled visits only)
    startsAt: { type: Date },                     // exact moment, used for reminders
    type: { type: String, enum: Object.values(APPOINTMENT_TYPES), default: APPOINTMENT_TYPES.SCHEDULED },
    status: { type: String, enum: Object.values(APPOINTMENT_STATUS), default: APPOINTMENT_STATUS.BOOKED },
    reason: { type: String, trim: true, maxlength: 200, default: "" },
    notes: { type: String, maxlength: 300, default: "" },

    tokenNumber: { type: Number },
    checkedInAt: Date,
    startedAt: Date,
    completedAt: Date,
    cancelledAt: Date,
    cancelReason: { type: String, maxlength: 200 },

    slotKey: { type: String },

    // Reminder due time. V7 stores it; sending by SMS / WhatsApp arrives in V13.
    remindAt: Date,
    reminderStatus: { type: String, enum: ["none", "pending", "sent", "skipped", "failed"], default: "none" },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

AppointmentSchema.plugin(tenantPlugin, { branchScoped: true });

AppointmentSchema.index({ clinicId: 1, branchId: 1, date: 1, status: 1 });
AppointmentSchema.index({ clinicId: 1, doctorId: 1, date: 1 });
AppointmentSchema.index({ clinicId: 1, patientId: 1, date: -1 });
AppointmentSchema.index({ reminderStatus: 1, remindAt: 1 });
// One active booking per doctor, date and time (only appointments that have a slotKey).
AppointmentSchema.index({ clinicId: 1, slotKey: 1 }, { unique: true, partialFilterExpression: { slotKey: { $type: "string" } } });

export default mongoose.models.Appointment || mongoose.model("Appointment", AppointmentSchema);
