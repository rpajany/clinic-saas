import Appointment from "@/models/Appointment";
import Consultation from "@/models/Consultation";
import Branch from "@/models/Branch";
import DoctorProfile from "@/models/DoctorProfile";
import Patient from "@/models/Patient";
import User from "@/models/User";
import { ROLES } from "@/config/constants";
import { can } from "@/lib/auth/permissions";
import { WEEK_DAYS } from "@/config/clinic-options";
import { plain } from "@/lib/platform/queries";
import { scopeToBranches, scopeToClinic } from "@/lib/tenant/scope";
import { isObjectId } from "@/lib/validators";
import { fullName } from "@/lib/patients/utils";
import { allowedActions } from "@/lib/appointments/rules";
import { addDaysToDate, isValidDate, startOfWeek, weekdayKey } from "@/lib/appointments/time";
import { getClinicClock } from "@/lib/appointments/service";

const DAY_SHORT = Object.fromEntries(WEEK_DAYS.map((d) => [d.key, d.label.slice(0, 3)]));

// Doctors of the clinic who are switched on and assigned to a branch.
async function doctorsOfBranch(user, branchId) {
  return User.find(scopeToClinic(user, { role: ROLES.DOCTOR, isActive: true, branchIds: branchId })).sort({ name: 1 }).select("name").lean();
}


// The consultation (if any) of each appointment, for users allowed to see consultations.
// A draft is only reported to its own doctor.
async function consultationMap(user, appointmentIds) {
  if (appointmentIds.length === 0 || !can(user.role, "consultations:view")) return new Map();
  const list = await Consultation.find(scopeToClinic(user, { appointmentId: { $in: appointmentIds } })).select("appointmentId status doctorId").lean();
  return new Map(
    list
      .filter((c) => c.status === "finalized" || String(c.doctorId) === user.id)
      .map((c) => [String(c.appointmentId), { id: String(c._id), status: c.status }])
  );
}

// Looks up names for a list of appointments in two queries.
async function withNames(user, appointments, doctorsById) {
  const patients = await Patient.find(scopeToClinic(user, { _id: { $in: appointments.map((a) => a.patientId) } }))
    .select("firstName lastName patientNumber phone").lean();
  const patientById = new Map(patients.map((p) => [String(p._id), p]));
  return appointments.map((a) => {
    const p = patientById.get(String(a.patientId)) || {};
    return {
      id: String(a._id),
      date: a.date,
      time: a.startTime,
      endTime: a.endTime || "",
      type: a.type,
      status: a.status,
      token: a.tokenNumber || null,
      reason: a.reason || "",
      patientId: String(a.patientId),
      patientName: p.firstName ? fullName(p) : "Unknown patient",
      patientNumber: p.patientNumber || "",
      doctorId: String(a.doctorId),
      doctorName: doctorsById.get(String(a.doctorId)) || "Doctor",
    };
  });
}

/** Calendar: one day's appointments for the current branch, plus a week strip with counts. */
export async function getAgenda(user, { date, doctorId } = {}) {
  const clock = await getClinicClock(user.clinicId);
  const day = isValidDate(date) ? date : clock.today;
  const branchId = user.currentBranchId;
  if (!branchId) return plain({ date: day, today: clock.today, noBranch: true, week: [], appointments: [], doctors: [], branchName: "" });

  const weekStart = startOfWeek(day);
  const weekEnd = addDaysToDate(weekStart, 6);
  const doctorFilter = isObjectId(doctorId) ? { doctorId } : {};

  const [weekRows, dayRows, doctors] = await Promise.all([
    Appointment.find(scopeToClinic(user, { branchId, date: { $gte: weekStart, $lte: weekEnd }, ...doctorFilter })).select("date status").lean(),
    Appointment.find(scopeToClinic(user, { branchId, date: day, ...doctorFilter })).sort({ startTime: 1, tokenNumber: 1 }).lean(),
    doctorsOfBranch(user, branchId),
  ]);

  const counts = {};
  for (const r of weekRows) if (r.status !== "cancelled") counts[r.date] = (counts[r.date] || 0) + 1;
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDaysToDate(weekStart, i);
    return { date: d, label: DAY_SHORT[weekdayKey(d)], dayOfMonth: Number(d.slice(8)), count: counts[d] || 0, isToday: d === clock.today, isSelected: d === day };
  });

  const doctorsById = new Map(doctors.map((d) => [String(d._id), d.name]));
  const appointments = await withNames(user, dayRows, doctorsById);
  const withActions = appointments.map((a) => ({
    ...a,
    actions: allowedActions({ status: a.status, role: user.role, isOwn: a.doctorId === user.id, date: a.date, today: clock.today }),
  }));

  return plain({
    date: day, today: clock.today, noBranch: false, week, appointments: withActions,
    doctors: doctors.map((d) => ({ id: String(d._id), name: d.name })),
    branchName: user.branches.find((b) => b.id === branchId)?.name || "",
  });
}

/** One appointment with everything the detail screen needs. Null if not found or not allowed. */
export async function getAppointmentDetail(user, id) {
  if (!isObjectId(id)) return null;
  const appt = await Appointment.findOne(scopeToBranches(user, { _id: id })).lean();
  if (!appt) return null;

  const [clock, patient, branch, doctors] = await Promise.all([
    getClinicClock(user.clinicId),
    Patient.findOne(scopeToClinic(user, { _id: appt.patientId })).select("firstName lastName patientNumber phone").lean(),
    Branch.findOne(scopeToClinic(user, { _id: appt.branchId })).select("name").lean(),
    doctorsOfBranch(user, appt.branchId),
  ]);
  const doctorsById = new Map(doctors.map((d) => [String(d._id), d.name]));
  if (!doctorsById.has(String(appt.doctorId))) {
    const d = await User.findById(appt.doctorId).select("name").lean();
    if (d) doctorsById.set(String(d._id), d.name);
  }
  const [row] = await withNames(user, [appt], doctorsById);
  const consultations = await consultationMap(user, [appt._id]);

  return plain({
    appointment: {
      ...row,
      notes: appt.notes || "",
      branchId: String(appt.branchId),
      branchName: branch?.name || "",
      cancelReason: appt.cancelReason || "",
      checkedInAt: appt.checkedInAt || null,
      startedAt: appt.startedAt || null,
      completedAt: appt.completedAt || null,
      cancelledAt: appt.cancelledAt || null,
      createdAt: appt.createdAt,
      reminderStatus: appt.reminderStatus,
      remindAt: appt.remindAt || null,
    },
    actions: allowedActions({ status: appt.status, role: user.role, isOwn: String(appt.doctorId) === user.id, date: appt.date, today: clock.today }),
    consultation: consultations.get(String(appt._id)) || null,
    canConsult: can(user.role, "consultations:update") && String(appt.doctorId) === user.id,
    doctors: doctors.map((d) => ({ id: String(d._id), name: d.name })),
    patientPhone: patient?.phone || "",
    today: clock.today,
    timezone: clock.timezone,
  });
}

/**
 * The live queue for today at the current branch.
 * One entry per doctor who is working today or already has patients today.
 */
export async function getQueue(user) {
  const clock = await getClinicClock(user.clinicId);
  const branchId = user.currentBranchId;
  const branchName = user.branches.find((b) => b.id === branchId)?.name || "";
  if (!branchId) return plain({ noBranch: true, today: clock.today, branchName, doctors: [], doctorOptions: [] });

  const [rows, branchDoctors] = await Promise.all([
    Appointment.find(scopeToClinic(user, { branchId, date: clock.today })).sort({ tokenNumber: 1, startTime: 1 }).lean(),
    doctorsOfBranch(user, branchId),
  ]);
  const profiles = await DoctorProfile.find(scopeToClinic(user, { userId: { $in: branchDoctors.map((d) => d._id) } })).lean();
  const profileOf = new Map(profiles.map((p) => [String(p.userId), p]));
  const todayKey = weekdayKey(clock.today);

  const doctorsById = new Map(branchDoctors.map((d) => [String(d._id), d.name]));
  // Doctors who have patients today but are no longer on this branch's list still need a name.
  const missing = [...new Set(rows.map((r) => String(r.doctorId)))].filter((id) => !doctorsById.has(id));
  if (missing.length) (await User.find({ _id: { $in: missing } }).select("name").lean()).forEach((d) => doctorsById.set(String(d._id), d.name));

  const appointments = await withNames(user, rows, doctorsById);
  const consultations = await consultationMap(user, rows.map((r) => r._id));
  const canConsult = can(user.role, "consultations:update");
  const byDoctor = new Map();
  for (const a of appointments) {
    if (!byDoctor.has(a.doctorId)) byDoctor.set(a.doctorId, []);
    byDoctor.get(a.doctorId).push({
      ...a,
      consultation: consultations.get(a.id) || null,
      // The doctor of the visit can open the consultation while the patient is with them.
      canConsult: canConsult && a.doctorId === user.id,
      actions: allowedActions({ status: a.status, role: user.role, isOwn: a.doctorId === user.id, date: clock.today, today: clock.today }),
    });
  }

  // Show doctors who work here today (and are not on leave), plus anyone with patients today.
  const shown = [];
  for (const d of branchDoctors) {
    const p = profileOf.get(String(d._id)) || {};
    const worksToday =
      (p.schedule || []).some((b) => String(b.branchId) === branchId && b.day === todayKey) &&
      !(p.leaves || []).some((l) => l.from <= clock.today && clock.today <= l.to);
    if (worksToday || byDoctor.has(String(d._id))) shown.push({ id: String(d._id), name: d.name, specialty: p.specialty || "" });
  }
  for (const id of byDoctor.keys()) {
    if (!shown.some((s) => s.id === id)) shown.push({ id, name: doctorsById.get(id) || "Doctor", specialty: "" });
  }

  const doctors = shown.map((d) => {
    const list = byDoctor.get(d.id) || [];
    return {
      ...d,
      serving: list.find((a) => a.status === "in_consultation") || null,
      waiting: list.filter((a) => a.status === "checked_in").sort((a, b) => (a.token || 0) - (b.token || 0)),
      upcoming: list.filter((a) => a.status === "booked").sort((a, b) => a.time.localeCompare(b.time)),
      completed: list.filter((a) => a.status === "completed").length,
      missed: list.filter((a) => a.status === "cancelled" || a.status === "no_show").length,
    };
  });

  return plain({
    noBranch: false, today: clock.today, branchName, doctors,
    // Doctors that can take a walk-in here (active and assigned to this branch).
    doctorOptions: branchDoctors.map((d) => ({ id: String(d._id), name: d.name })),
  });
}

/** Recent and upcoming appointments of one patient (for the patient page). */
export async function listPatientAppointments(user, patientId) {
  if (!isObjectId(patientId)) return [];
  const rows = await Appointment.find(scopeToClinic(user, { patientId })).sort({ date: -1, startTime: -1 }).limit(10).lean();
  const doctors = await User.find({ _id: { $in: rows.map((r) => r.doctorId) } }).select("name").lean();
  const doctorsById = new Map(doctors.map((d) => [String(d._id), d.name]));
  return plain(
    rows.map((a) => ({
      id: String(a._id), date: a.date, time: a.startTime, status: a.status, type: a.type,
      doctorName: doctorsById.get(String(a.doctorId)) || "Doctor", reason: a.reason || "",
    }))
  );
}

/** Today's numbers for the dashboard (current branch). */
export async function getTodayStats(user) {
  const branchId = user.currentBranchId;
  if (!branchId) return null;
  // A doctor's consultations that were saved but never finalized.
  const myDrafts = user.role === ROLES.DOCTOR && can(user.role, "consultations:view")
    ? await Consultation.countDocuments(scopeToClinic(user, { doctorId: user.id, status: "draft" }))
    : 0;
  const clock = await getClinicClock(user.clinicId);
  const rows = await Appointment.find(scopeToClinic(user, { branchId, date: clock.today })).select("status").lean();
  const count = (status) => rows.filter((r) => r.status === status).length;
  return {
    total: rows.filter((r) => r.status !== "cancelled").length,
    waiting: count("checked_in"),
    withDoctor: count("in_consultation"),
    completed: count("completed"),
    myDrafts,
    branchName: user.branches.find((b) => b.id === branchId)?.name || "",
  };
}

/** Doctors that can be booked at the current branch (for the booking form). */
export async function listBookableDoctors(user) {
  if (!user.currentBranchId) return [];
  const doctors = await doctorsOfBranch(user, user.currentBranchId);
  const profiles = await DoctorProfile.find(scopeToClinic(user, { userId: { $in: doctors.map((d) => d._id) } })).lean();
  const profileOf = new Map(profiles.map((p) => [String(p.userId), p]));
  return doctors
    .filter((d) => profileOf.get(String(d._id))?.isAcceptingAppointments !== false)
    .map((d) => ({ id: String(d._id), name: d.name, specialty: profileOf.get(String(d._id))?.specialty || "" }));
}
