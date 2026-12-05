import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, readJson } from "@/lib/api-handler";
import { parseWalkInInput } from "@/lib/appointments/input";
import { getClinicClock, loadDoctorForBranch, nextTokenNumber, resolveBranchId } from "@/lib/appointments/service";
import { scopeToClinic } from "@/lib/tenant/scope";
import Appointment from "@/models/Appointment";
import Patient from "@/models/Patient";

export const dynamic = "force-dynamic";

/**
 * POST /api/appointments/walk-in   body: { patientId, doctorId, reason?, confirmDuplicate? }
 * A patient who arrives without a booking. They join the doctor's queue at once with the next token number.
 */
export const POST = apiRoute(async ({ request, user }) => {
  const body = await readJson(request);
  const { value, error } = parseWalkInInput(body);
  if (error) throw new ApiError(error, 400);

  const branchId = resolveBranchId(user);
  const patient = await Patient.findOne(scopeToClinic(user, { _id: value.patientId })).select("isActive").lean();
  if (!patient) throw new ApiError("Patient not found.", 404);
  if (!patient.isActive) throw new ApiError("This patient is archived. Restore the patient first.", 409);

  const doctor = await loadDoctorForBranch(user, value.doctorId, branchId);
  if (!doctor) throw new ApiError("This doctor does not work at this branch.", 404);

  const clock = await getClinicClock(user.clinicId);

  // Already waiting or with this doctor today? Ask first.
  if (body.confirmDuplicate !== true) {
    const waiting = await Appointment.exists(scopeToClinic(user, {
      patientId: value.patientId, doctorId: value.doctorId, date: clock.today,
      status: { $in: ["checked_in", "in_consultation"] },
    }));
    if (waiting) throw new ApiError("This patient is already in this doctor's queue.", 409, { code: "duplicate" });
  }

  const tokenNumber = await nextTokenNumber(user.clinicId, branchId, value.doctorId, clock.today);
  const appointment = await Appointment.create({
    clinicId: user.clinicId,
    branchId,
    patientId: value.patientId,
    doctorId: value.doctorId,
    date: clock.today,
    startTime: clock.nowTime,
    startsAt: clock.now,
    type: "walk_in",
    status: "checked_in",
    reason: value.reason,
    tokenNumber,
    checkedInAt: clock.now,
    createdBy: user.id,
    updatedBy: user.id,
  });

  return ok({ appointment: { id: String(appointment._id), tokenNumber } }, 201);
}, { permission: "appointments:create" });
