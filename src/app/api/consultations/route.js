import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, parseObjectId, readJson } from "@/lib/api-handler";
import { buildSnapshot } from "@/lib/consultations/templates";
import { ensureDefaultTemplates } from "@/lib/consultations/service";
import { scopeToBranches, scopeToClinic } from "@/lib/tenant/scope";
import Appointment from "@/models/Appointment";
import Consultation from "@/models/Consultation";
import ConsultationTemplate from "@/models/ConsultationTemplate";

export const dynamic = "force-dynamic";

/**
 * POST /api/consultations   body: { appointmentId }
 * Opens the consultation of an appointment (or returns the one that already exists).
 * Only the doctor of the appointment can do this, and the patient must already be "with the doctor".
 */
export const POST = apiRoute(async ({ request, user }) => {
  const appointmentId = parseObjectId((await readJson(request)).appointmentId, "appointment id");

  const appt = await Appointment.findOne(scopeToBranches(user, { _id: appointmentId })).lean();
  if (!appt) throw new ApiError("Appointment not found.", 404);
  if (String(appt.doctorId) !== user.id) throw new ApiError("Only the doctor of this appointment can open the consultation.", 403);

  const existing = await Consultation.findOne(scopeToClinic(user, { appointmentId })).select("status").lean();
  if (existing) return ok({ consultation: { id: String(existing._id), status: existing.status } });

  if (appt.status !== "in_consultation") {
    throw new ApiError("Call the patient in from the queue first, then open the consultation.", 409);
  }

  // Start with the clinic's first template (General consultation unless the clinic changed the order).
  await ensureDefaultTemplates(user.clinicId);
  const template = await ConsultationTemplate.findOne(scopeToClinic(user, { isActive: true })).sort({ sortOrder: 1, name: 1 }).lean();

  try {
    const created = await Consultation.create({
      clinicId: user.clinicId, // always from the signed-in user
      branchId: appt.branchId,
      appointmentId,
      patientId: appt.patientId,
      doctorId: user.id,
      date: appt.date,
      template: template ? buildSnapshot(template) : undefined,
      createdBy: user.id,
      updatedBy: user.id,
    });
    return ok({ consultation: { id: String(created._id), status: created.status } }, 201);
  } catch (error) {
    // Opened twice at the same moment: use the one that was created first.
    if (error?.code === 11000) {
      const again = await Consultation.findOne(scopeToClinic(user, { appointmentId })).select("status").lean();
      if (again) return ok({ consultation: { id: String(again._id), status: again.status } });
    }
    throw error;
  }
}, { permission: "consultations:create" });
