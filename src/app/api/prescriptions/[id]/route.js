import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, parseObjectId, readJson } from "@/lib/api-handler";
import { parseCancelReason, parsePrescriptionInput } from "@/lib/prescriptions/input";
import { issuePrescription } from "@/lib/prescriptions/service";
import { scopeToClinic } from "@/lib/tenant/scope";
import Prescription from "@/models/Prescription";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/prescriptions/:id
 *   { action: "cancel", reason }                           withdraw a draft or an issued prescription
 *   { items, notes }                                       save the draft
 *   { items, notes, issue: true, acknowledgeAllergies? }   save and issue (locks it, gives it its number)
 * Only the doctor who wrote it can do any of this. An issued prescription is never edited:
 * to correct a mistake, cancel it and issue a new one.
 */
export const PATCH = apiRoute(async ({ request, user, params }) => {
  const id = parseObjectId(params.id, "prescription id");
  const body = await readJson(request);

  const rx = await Prescription.findOne(scopeToClinic(user, { _id: id }));
  if (!rx) throw new ApiError("Prescription not found.", 404);
  if (String(rx.doctorId) !== user.id) throw new ApiError("Only the doctor who wrote this prescription can change it.", 403);

  // --- Cancel ---
  if (body.action === "cancel") {
    if (rx.status === "cancelled") throw new ApiError("This prescription is already cancelled.", 409);
    const { value, error } = parseCancelReason(body);
    if (error) throw new ApiError(error, 400);
    rx.status = "cancelled";
    rx.cancelledAt = new Date();
    rx.cancelReason = value.reason;
    rx.cancelledBy = user.id;
    rx.updatedBy = user.id;
    await rx.save();
    return ok({ prescription: { id: String(rx._id), status: rx.status } });
  }

  // --- Edit or issue (drafts only) ---
  if (rx.status !== "draft") {
    throw new ApiError("An issued prescription cannot be changed. Cancel it and issue a new one.", 409);
  }
  const { value, error } = parsePrescriptionInput(body);
  if (error) throw new ApiError(error, 400);
  rx.items = value.items;
  rx.notes = value.notes;
  rx.updatedBy = user.id;

  if (body.issue === true) {
    await issuePrescription(user, rx, { acknowledgeAllergies: body.acknowledgeAllergies === true });
  } else {
    await rx.save();
  }
  return ok({ prescription: { id: String(rx._id), status: rx.status, number: rx.prescriptionNumber || null } });
}, { permission: "prescriptions:update" });
