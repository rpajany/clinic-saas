import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, readJson } from "@/lib/api-handler";
import { MAX_ADVANCE_DAYS } from "@/config/appointment-options";
import { AVAILABILITY_MESSAGES, findFreeSlot } from "@/lib/appointments/availability";
import { parseBookingInput } from "@/lib/appointments/input";
import { reminderFields } from "@/lib/appointments/reminders";
import { getDoctorAvailability, resolveBranchId, slotKeyOf } from "@/lib/appointments/service";
import { addDaysToDate, zonedToUtc } from "@/lib/appointments/time";
import { scopeToClinic } from "@/lib/tenant/scope";
import Appointment from "@/models/Appointment";
import Patient from "@/models/Patient";

export const dynamic = "force-dynamic";

/**
 * POST /api/appointments   body: { patientId, doctorId, date, startTime, reason?, notes?, confirmDuplicate? }
 * Books a time slot at the branch chosen in the top bar.
 * The server works out the free slots again itself, so a booking outside the doctor's hours,
 * in the past, or on a taken slot is always refused, whatever the screen sent.
 */
export const POST = apiRoute(async ({ request, user }) => {
  const body = await readJson(request);
  const { value, error } = parseBookingInput(body);
  if (error) throw new ApiError(error, 400);

  const branchId = resolveBranchId(user);
  const patient = await Patient.findOne(scopeToClinic(user, { _id: value.patientId })).select("isActive firstName").lean();
  if (!patient) throw new ApiError("Patient not found.", 404);
  if (!patient.isActive) throw new ApiError("This patient is archived. Restore the patient first.", 409);

  const { availability, slotMinutes, clock } = await getDoctorAvailability(user, { doctorId: value.doctorId, date: value.date, branchId });
  if (value.date > addDaysToDate(clock.today, MAX_ADVANCE_DAYS)) {
    throw new ApiError(`Appointments can be booked up to ${MAX_ADVANCE_DAYS} days ahead.`, 400);
  }
  if (availability.status !== "ok") throw new ApiError(AVAILABILITY_MESSAGES[availability.status], 409);
  const slot = findFreeSlot(availability, value.startTime);
  if (!slot) throw new ApiError("That time is not available. Please choose another slot.", 409, { code: "slot_taken" });

  // The same patient already has a visit with this doctor that day? Ask first.
  if (body.confirmDuplicate !== true) {
    const same = await Appointment.exists(scopeToClinic(user, {
      patientId: value.patientId, doctorId: value.doctorId, date: value.date,
      status: { $in: ["booked", "checked_in", "in_consultation"] },
    }));
    if (same) {
      throw new ApiError("This patient already has an appointment with this doctor on this day.", 409, { code: "duplicate" });
    }
  }

  const startsAt = zonedToUtc(value.date, slot.start, clock.timezone);
  try {
    const appointment = await Appointment.create({
      clinicId: user.clinicId, // always from the signed-in user
      branchId,
      patientId: value.patientId,
      doctorId: value.doctorId,
      date: value.date,
      startTime: slot.start,
      endTime: slot.end,
      startsAt,
      type: "scheduled",
      status: "booked",
      reason: value.reason,
      notes: value.notes,
      slotKey: slotKeyOf(value.doctorId, value.date, slot.start),
      ...reminderFields(clock.settings, startsAt, clock.now),
      createdBy: user.id,
      updatedBy: user.id,
    });
    return ok({ appointment: { id: String(appointment._id), date: appointment.date, startTime: appointment.startTime } }, 201);
  } catch (err) {
    // Someone else took the slot between our check and the save.
    if (err?.code === 11000) throw new ApiError("That time was just taken. Please choose another slot.", 409, { code: "slot_taken" });
    throw err;
  }
}, { permission: "appointments:create" });
