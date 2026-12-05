import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, parseObjectId, readJson } from "@/lib/api-handler";
import { parseAddendum } from "@/lib/consultations/input";
import { canAddAddendum } from "@/lib/consultations/rules";
import { scopeToClinic } from "@/lib/tenant/scope";
import Consultation from "@/models/Consultation";

export const dynamic = "force-dynamic";

const MAX_ADDENDA = 50;

/**
 * POST /api/consultations/:id/addenda   body: { text }
 * Adds a dated note to a FINALIZED consultation. Notes are only ever added at the end:
 * nothing already written can be changed or removed.
 */
export const POST = apiRoute(async ({ request, user, params }) => {
  const id = parseObjectId(params.id, "consultation id");
  const { value, error } = parseAddendum(await readJson(request));
  if (error) throw new ApiError(error, 400);

  const c = await Consultation.findOne(scopeToClinic(user, { _id: id })).select("doctorId status addenda").lean();
  if (!c) throw new ApiError("Consultation not found.", 404);
  const isOwner = String(c.doctorId) === user.id;
  if (!isOwner) throw new ApiError("Only the doctor of this visit can add a note.", 403);
  if (!canAddAddendum({ status: c.status, isOwner })) throw new ApiError("Notes can only be added after the consultation is finalized.", 409);
  if ((c.addenda || []).length >= MAX_ADDENDA) throw new ApiError(`A consultation can have up to ${MAX_ADDENDA} notes.`, 409);

  // $push adds to the end in one step and leaves everything else untouched.
  await Consultation.updateOne(
    scopeToClinic(user, { _id: id, status: "finalized" }),
    { $push: { addenda: { text: value.text, by: user.id, byName: user.name, at: new Date() } } }
  );
  return ok({ added: true }, 201);
}, { permission: "consultations:update" });
