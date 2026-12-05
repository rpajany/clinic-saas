import Appointment from "@/models/Appointment";
import Branch from "@/models/Branch";
import Clinic from "@/models/Clinic";
import Counter from "@/models/Counter";
import DoctorProfile from "@/models/DoctorProfile";
import User from "@/models/User";
import { ApiError } from "@/lib/api-handler";
import { mergeSettings } from "@/config/clinic-options";
import { ROLES } from "@/config/constants";
import { scopeToClinic } from "@/lib/tenant/scope";
import { computeAvailability } from "@/lib/appointments/availability";
import { minutesOf, timeInZone, timeOf, todayInZone } from "@/lib/appointments/time";

/** The clinic's settings and what "today" and "now" are in the clinic's time zone. */
export async function getClinicClock(clinicId) {
  const clinic = await Clinic.findById(clinicId).select("settings").lean();
  const settings = mergeSettings(clinic?.settings);
  const now = new Date();
  return { settings, timezone: settings.timezone, now, today: todayInZone(settings.timezone, now), nowTime: timeInZone(settings.timezone, now) };
}

/**
 * Which branch is meant? The one asked for (if the user may use it) or the one chosen in the top bar.
 * Clinic admins may use any active branch. Everyone else only their own branches.
 */
export function resolveBranchId(user, requested) {
  if (requested) {
    if (!user.branches.some((b) => b.id === String(requested))) throw new ApiError("You cannot work in this branch.", 403);
    return String(requested);
  }
  if (!user.currentBranchId) throw new ApiError("Choose a branch in the top bar first.", 409);
  return user.currentBranchId;
}

/** A doctor of this clinic who is switched on and assigned to the branch. Null if not. */
export async function loadDoctorForBranch(user, doctorId, branchId) {
  const doctor = await User.findOne(scopeToClinic(user, { _id: doctorId, role: ROLES.DOCTOR, isActive: true })).lean();
  if (!doctor) return null;
  const assigned = (doctor.branchIds || []).map(String).includes(String(branchId));
  return assigned ? doctor : null;
}

/**
 * Free and taken times of a doctor at a branch on a date.
 * Pass excludeAppointmentId when moving an appointment, so it does not block its own slot.
 */
export async function getDoctorAvailability(user, { doctorId, date, branchId, excludeAppointmentId }) {
  const clock = await getClinicClock(user.clinicId);
  const doctor = await loadDoctorForBranch(user, doctorId, branchId);
  if (!doctor) throw new ApiError("This doctor does not work at this branch.", 404);

  const profile = (await DoctorProfile.findOne(scopeToClinic(user, { userId: doctorId })).lean()) || {};
  const slotMinutes = profile.slotMinutes || clock.settings.slotMinutes;
  const blocks = (profile.schedule || []).filter((b) => String(b.branchId) === String(branchId));

  // Times held by active bookings (walk-ins have no slot, so they never block one).
  const filter = { doctorId, date, slotKey: { $type: "string" } };
  if (excludeAppointmentId) filter._id = { $ne: excludeAppointmentId };
  const booked = await Appointment.find(scopeToClinic(user, filter)).select("startTime endTime").lean();
  const taken = booked.map((a) => ({ start: a.startTime, end: a.endTime || timeOf(minutesOf(a.startTime) + slotMinutes) }));

  const availability = computeAvailability({
    date, today: clock.today, nowTime: clock.nowTime, blocks, leaves: profile.leaves || [],
    slotMinutes, accepting: profile.isAcceptingAppointments !== false, taken,
  });
  return { doctor, slotMinutes, availability, clock };
}

/**
 * The next token number for a doctor's queue on a day: 1, 2, 3 ...
 * The database adds 1 in one step, so two receptionists can never hand out the same number.
 */
export async function nextTokenNumber(clinicId, branchId, doctorId, date) {
  const name = `token:${branchId}:${doctorId}:${date}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const counter = await Counter.findOneAndUpdate({ clinicId, name }, { $inc: { seq: 1 } }, { upsert: true, new: true });
      return counter.seq;
    } catch (error) {
      if (error?.code === 11000) continue; // two first-ever requests collided; try again
      throw error;
    }
  }
  throw new Error("Could not create a token number.");
}

// Name of a branch for screens.
export async function getBranchName(user, branchId) {
  const branch = await Branch.findOne(scopeToClinic(user, { _id: branchId })).select("name").lean();
  return branch?.name || "";
}

export const slotKeyOf = (doctorId, date, startTime) => `${doctorId}|${date}|${startTime}`;
