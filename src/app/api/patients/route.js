import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, readJson } from "@/lib/api-handler";
import { parsePatientInput } from "@/lib/patients/input";
import { nextPatientNumber } from "@/lib/patients/numbering";
import { fullName } from "@/lib/patients/utils";
import { scopeToClinic } from "@/lib/tenant/scope";
import Patient from "@/models/Patient";

export const dynamic = "force-dynamic";

/**
 * POST /api/patients  - register a new patient in the signed-in user's clinic.
 * If another active patient has the same phone number we answer 409 with code "duplicate".
 * The screen then asks "save anyway?" and sends the form again with confirmDuplicate:true.
 */
export const POST = apiRoute(async ({ request, user }) => {
  const body = await readJson(request);
  const { value, error } = parsePatientInput(body);
  if (error) throw new ApiError(error, 400);

  if (value.phoneKey && body.confirmDuplicate !== true) {
    const same = await Patient.findOne(scopeToClinic(user, { phoneKey: value.phoneKey, isActive: true }))
      .select("firstName lastName patientNumber")
      .lean();
    if (same) {
      throw new ApiError(
        `A patient with this phone number already exists: ${fullName(same)} (${same.patientNumber}).`,
        409,
        { code: "duplicate", existingId: String(same._id) }
      );
    }
  }

  const patientNumber = await nextPatientNumber(user.clinicId);
  const patient = await Patient.create({
    ...value,
    patientNumber,
    clinicId: user.clinicId, // always from the signed-in user, never from the request
    branchId: user.currentBranchId || undefined,
    createdBy: user.id,
    updatedBy: user.id,
  });

  return ok({ patient: { id: String(patient._id), patientNumber } }, 201);
}, { permission: "patients:create" });
