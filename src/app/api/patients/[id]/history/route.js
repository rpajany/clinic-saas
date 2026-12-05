import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, parseObjectId, readJson } from "@/lib/api-handler";
import { parseMedicalHistoryInput } from "@/lib/patients/input";
import { scopeToClinic } from "@/lib/tenant/scope";
import Patient from "@/models/Patient";

export const dynamic = "force-dynamic";

// PATCH /api/patients/:id/history  - save the patient's medical background
// (allergies, long-term conditions, medicines, surgeries, family history, notes).
export const PATCH = apiRoute(async ({ request, user, params }) => {
  const id = parseObjectId(params.id, "patient id");
  const { value } = parseMedicalHistoryInput(await readJson(request));

  const patient = await Patient.findOne(scopeToClinic(user, { _id: id }));
  if (!patient) throw new ApiError("Patient not found.", 404);

  patient.medicalHistory = { ...value, updatedAt: new Date(), updatedBy: user.id };
  patient.updatedBy = user.id;
  await patient.save();
  return ok({ saved: true });
}, { permission: "patients:update" });
