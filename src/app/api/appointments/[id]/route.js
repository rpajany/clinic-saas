import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, parseObjectId, readJson } from "@/lib/api-handler";
import { MAX_ADVANCE_DAYS } from "@/config/appointment-options";
import { AVAILABILITY_MESSAGES, findFreeSlot } from "@/lib/appointments/availability";
import { parseCancelInput, parseRescheduleInput } from "@/lib/appointments/input";
import { reminderFields } from "@/lib/appointments/reminders";
import { allowedActions, nextStatus } from "@/lib/appointments/rules";
import { getClinicClock, getDoctorAvailability, nextTokenNumber, slotKeyOf } from "@/lib/appointments/service";
import { addDaysToDate, zonedToUtc } from "@/lib/appointments/time";
import { scopeToBranches, scopeToClinic } from "@/lib/tenant/scope";
import Appointment from "@/models/Appointment";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/appointments/:id   body: { action, ... }
 *   checkIn      patient arrived: status "checked_in" and the next token number (today only)
 *   start        doctor calls the patient in (one patient at a time per doctor)
 *   complete     consultation finished
 *   requeue      send the patient back to the waiting list (keeps the token)
 *   cancel       { reason? } frees the time slot
 *   noShow       patient did not come
 *   reschedule   { date, startTime, doctorId? } move a booked appointment to another free slot
 * The appointment is looked up with the user's clinic and allowed branches, and the role rules
 * in src/lib/appointments/rules.js decide who may do what.
 */
export const PATCH = apiRoute(async ({ request, user, params }) => {
  const id = parseObjectId(params.id, "appointment id");
  const body = await readJson(request);
  const action = String(body.action ?? "");

  const appt = await Appointment.findOne(scopeToBranches(user, { _id: id }));
  if (!appt) throw new ApiError("Appointment not found.", 404);

  const clock = await getClinicClock(user.clinicId);
  const allowed = allowedActions({
    status: appt.status, role: user.role, isOwn: String(appt.doctorId) === user.id, date: appt.date, today: clock.today,
  });
  if (!allowed.includes(action)) {
    // Say why: either the status does not fit, or this person may not do it.
    const fits = action === "reschedule" ? appt.status === "booked" : nextStatus(action, appt.status);
    throw new ApiError(fits ? "You cannot do this." : "This appointment cannot be changed that way.", fits ? 403 : 409);
  }

  appt.updatedBy = user.id;

  if (action === "checkIn") {
    appt.tokenNumber = await nextTokenNumber(user.clinicId, appt.branchId, appt.doctorId, appt.date);
    appt.status = "checked_in";
    appt.checkedInAt = clock.now;
  } else if (action === "start") {
    // A doctor sees one patient at a time.
    const busy = await Appointment.exists(scopeToClinic(user, {
      doctorId: appt.doctorId, date: appt.date, status: "in_consultation", _id: { $ne: appt._id },
    }));
    if (busy) throw new ApiError("This doctor already has a patient. Complete or send that patient back to the queue first.", 409);
    appt.status = "in_consultation";
    appt.startedAt = clock.now;
  } else if (action === "complete") {
    appt.status = "completed";
    appt.completedAt = clock.now;
  } else if (action === "requeue") {
    appt.status = "checked_in";
    appt.startedAt = undefined;
  } else if (action === "cancel") {
    appt.status = "cancelled";
    appt.cancelledAt = clock.now;
    appt.cancelReason = parseCancelInput(body).value.reason;
    appt.slotKey = undefined; // the time slot is free again
  } else if (action === "noShow") {
    appt.status = "no_show";
  } else if (action === "reschedule") {
    const { value, error } = parseRescheduleInput(body);
    if (error) throw new ApiError(error, 400);

    const doctorId = value.doctorId || String(appt.doctorId);
    const { availability, clock: c } = await getDoctorAvailability(user, {
      doctorId, date: value.date, branchId: String(appt.branchId), excludeAppointmentId: String(appt._id),
    });
    if (value.date > addDaysToDate(c.today, MAX_ADVANCE_DAYS)) throw new ApiError(`Appointments can be booked up to ${MAX_ADVANCE_DAYS} days ahead.`, 400);
    if (availability.status !== "ok") throw new ApiError(AVAILABILITY_MESSAGES[availability.status], 409);
    const slot = findFreeSlot(availability, value.startTime);
    if (!slot) throw new ApiError("That time is not available. Please choose another slot.", 409, { code: "slot_taken" });

    const startsAt = zonedToUtc(value.date, slot.start, c.timezone);
    appt.doctorId = doctorId;
    appt.date = value.date;
    appt.startTime = slot.start;
    appt.endTime = slot.end;
    appt.startsAt = startsAt;
    appt.slotKey = slotKeyOf(doctorId, value.date, slot.start);
    Object.assign(appt, reminderFields(c.settings, startsAt, c.now));
  }

  try {
    await appt.save();
  } catch (err) {
    if (err?.code === 11000) throw new ApiError("That time was just taken. Please choose another slot.", 409, { code: "slot_taken" });
    throw err;
  }
  return ok({ appointment: { id: String(appt._id), status: appt.status, tokenNumber: appt.tokenNumber || null } });
}, { permission: "appointments:update" });
