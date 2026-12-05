import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, parseObjectId, readJson } from "@/lib/api-handler";
import { parseConsultationInput } from "@/lib/consultations/input";
import { canEdit, finalizeProblem } from "@/lib/consultations/rules";
import { buildSnapshot, parseTemplateValues } from "@/lib/consultations/templates";
import { hasVitals, parseVitals } from "@/lib/consultations/vitals";
import { isObjectId } from "@/lib/validators";
import { scopeToClinic } from "@/lib/tenant/scope";
import Appointment from "@/models/Appointment";
import Consultation from "@/models/Consultation";
import ConsultationTemplate from "@/models/ConsultationTemplate";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/consultations/:id
 * body: { vitals, complaint, historyOfIllness, examination, diagnoses, plan, advice,
 *         followUpDate, followUpNote, templateId, templateValues, finalize? }
 * Saves the draft. With finalize:true it also locks the record and completes the appointment.
 * Only the doctor of the visit can do this, and only while it is a draft.
 */
export const PATCH = apiRoute(async ({ request, user, params }) => {
  const id = parseObjectId(params.id, "consultation id");
  const body = await readJson(request);

  const c = await Consultation.findOne(scopeToClinic(user, { _id: id }));
  if (!c) throw new ApiError("Consultation not found.", 404);
  const isOwner = String(c.doctorId) === user.id;
  if (!isOwner) throw new ApiError("Only the doctor of this visit can change it.", 403);
  if (!canEdit({ status: c.status, isOwner })) {
    throw new ApiError("This consultation is finalized and locked. Add a note instead.", 409);
  }

  const vitals = parseVitals(body.vitals);
  if (vitals.error) throw new ApiError(vitals.error, 400);
  const written = parseConsultationInput(body);
  if (written.error) throw new ApiError(written.error, 400);

  // A different template? Copy it into the consultation. Otherwise keep the one we have.
  let snapshot = c.template ? { fields: c.template.fields.map((f) => ({ key: f.key, label: f.label, type: f.type, unit: f.unit, options: [...f.options] })) } : { fields: [] };
  let newTemplate = null;
  if (body.templateId && isObjectId(body.templateId) && String(body.templateId) !== String(c.template?.templateId)) {
    const t = await ConsultationTemplate.findOne(scopeToClinic(user, { _id: body.templateId, isActive: true })).lean();
    if (!t) throw new ApiError("That template is not available.", 400);
    newTemplate = buildSnapshot(t);
    snapshot = newTemplate;
  }
  const answers = parseTemplateValues(snapshot.fields, body.templateValues);
  if (answers.error) throw new ApiError(answers.error, 400);

  const now = new Date();
  if (newTemplate) c.template = newTemplate;
  c.templateValues = answers.value;
  c.markModified("templateValues");
  c.vitals = { ...vitals.value, recordedAt: hasVitals(vitals.value) ? c.vitals?.recordedAt || now : undefined };
  Object.assign(c, written.value);
  c.updatedBy = user.id;

  if (body.finalize === true) {
    const problem = finalizeProblem(written.value);
    if (problem) throw new ApiError(problem, 400);
    c.status = "finalized";
    c.finalizedAt = now;
    c.finalizedBy = user.id;
  }
  await c.save();

  // Finalizing ends the visit: the patient leaves the "with the doctor" step of the queue.
  if (c.status === "finalized") {
    await Appointment.updateOne(
      scopeToClinic(user, { _id: c.appointmentId, status: "in_consultation" }),
      { status: "completed", completedAt: now, updatedBy: user.id }
    );
  }
  return ok({ consultation: { id: String(c._id), status: c.status, savedAt: now.toISOString() } });
}, { permission: "consultations:update" });
