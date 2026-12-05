import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, parseObjectId, readJson } from "@/lib/api-handler";
import { can } from "@/lib/auth/permissions";
import { parsePatientInput } from "@/lib/patients/input";
import { fullName } from "@/lib/patients/utils";
import { scopeToClinic } from "@/lib/tenant/scope";
import Patient from "@/models/Patient";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/patients/:id
 *   { action: "archive" | "restore" }   hide or bring back a patient (needs patients:delete)
 *   { firstName, ... }                  edit the details
 * The patient is looked up together with the user's clinicId, so another clinic's patient is never found.
 */
export const PATCH = apiRoute(async ({ request, user, params }) => {
  const id = parseObjectId(params.id, "patient id");
  const body = await readJson(request);

  const patient = await Patient.findOne(scopeToClinic(user, { _id: id }));
  if (!patient) throw new ApiError("Patient not found.", 404);

  // --- Archive / restore ---
  if (body.action === "archive" || body.action === "restore") {
    if (!can(user.role, "patients:delete")) throw new ApiError("You do not have permission to do this.", 403);
    patient.isActive = body.action === "restore";
    patient.archivedAt = patient.isActive ? undefined : new Date();
    patient.updatedBy = user.id;
    await patient.save();
    return ok({ patient: { id: String(patient._id), isActive: patient.isActive } });
  }

  // --- Edit details ---
  const { value, error } = parsePatientInput(body);
  if (error) throw new ApiError(error, 400);

  // Phone number changed to one that another patient already has? Ask first.
  if (value.phoneKey && value.phoneKey !== patient.phoneKey && body.confirmDuplicate !== true) {
    const same = await Patient.findOne(
      scopeToClinic(user, { phoneKey: value.phoneKey, isActive: true, _id: { $ne: patient._id } })
    ).select("firstName lastName patientNumber").lean();
    if (same) {
      throw new ApiError(
        `Another patient already has this phone number: ${fullName(same)} (${same.patientNumber}).`,
        409,
        { code: "duplicate", existingId: String(same._id) }
      );
    }
  }

  patient.set({ ...value, updatedBy: user.id });
  await patient.save();
  return ok({ patient: { id: String(patient._id) } });
}, { permission: "patients:update" });
