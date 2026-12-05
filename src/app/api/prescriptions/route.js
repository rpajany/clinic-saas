import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, parseObjectId, readJson } from "@/lib/api-handler";
import { parsePrescriptionInput } from "@/lib/prescriptions/input";
import { scopeToClinic } from "@/lib/tenant/scope";
import Consultation from "@/models/Consultation";
import Prescription from "@/models/Prescription";

export const dynamic = "force-dynamic";

/**
 * POST /api/prescriptions   body: { consultationId, items, notes }
 * Starts a draft prescription for a consultation. Only the doctor of that consultation can do it.
 * (Issuing is a separate step: PATCH /api/prescriptions/:id with issue:true.)
 */
export const POST = apiRoute(async ({ request, user }) => {
  const body = await readJson(request);
  const consultationId = parseObjectId(body.consultationId, "consultation id");

  const consultation = await Consultation.findOne(scopeToClinic(user, { _id: consultationId })).lean();
  if (!consultation) throw new ApiError("Consultation not found.", 404);
  if (String(consultation.doctorId) !== user.id) throw new ApiError("Only the doctor of this consultation can prescribe.", 403);

  const { value, error } = parsePrescriptionInput(body);
  if (error) throw new ApiError(error, 400);

  const created = await Prescription.create({
    clinicId: user.clinicId, // always from the signed-in user
    branchId: consultation.branchId,
    consultationId,
    patientId: consultation.patientId,
    doctorId: user.id,
    status: "draft",
    items: value.items,
    notes: value.notes,
    createdBy: user.id,
    updatedBy: user.id,
  });
  return ok({ prescription: { id: String(created._id), status: created.status } }, 201);
}, { permission: "prescriptions:create" });
