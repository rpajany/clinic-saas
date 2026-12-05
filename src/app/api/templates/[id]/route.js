import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, parseObjectId, readJson } from "@/lib/api-handler";
import { parseTemplateInput } from "@/lib/consultations/templates";
import { scopeToClinic } from "@/lib/tenant/scope";
import ConsultationTemplate from "@/models/ConsultationTemplate";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/templates/:id  - edit a template, or switch it on or off.
 * Consultations already written keep their own copy, so editing a template never changes old records.
 */
export const PATCH = apiRoute(async ({ request, user, params }) => {
  const id = parseObjectId(params.id, "template id");
  const { value, error } = parseTemplateInput(await readJson(request));
  if (error) throw new ApiError(error, 400);

  try {
    const updated = await ConsultationTemplate.findOneAndUpdate(scopeToClinic(user, { _id: id }), value, { new: true }).lean();
    if (!updated) throw new ApiError("Template not found.", 404);
    return ok({ template: { id: String(updated._id), name: updated.name } });
  } catch (err) {
    if (err?.code === 11000) throw new ApiError("A template with this name already exists.", 409);
    throw err;
  }
}, { permission: "settings:update" });
