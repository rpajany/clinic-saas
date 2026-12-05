import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, readJson } from "@/lib/api-handler";
import { parseTemplateInput } from "@/lib/consultations/templates";
import { ensureDefaultTemplates } from "@/lib/consultations/service";
import { scopeToClinic } from "@/lib/tenant/scope";
import ConsultationTemplate from "@/models/ConsultationTemplate";

export const dynamic = "force-dynamic";

// POST /api/templates  - add a specialty template to the clinic (clinic admin).
export const POST = apiRoute(async ({ request, user }) => {
  const { value, error } = parseTemplateInput(await readJson(request));
  if (error) throw new ApiError(error, 400);

  await ensureDefaultTemplates(user.clinicId); // so the new one does not stop the standard set from being added
  const last = await ConsultationTemplate.findOne(scopeToClinic(user)).sort({ sortOrder: -1 }).select("sortOrder").lean();
  try {
    const created = await ConsultationTemplate.create({ ...value, clinicId: user.clinicId, sortOrder: (last?.sortOrder ?? 0) + 1 });
    return ok({ template: { id: String(created._id), name: created.name } }, 201);
  } catch (err) {
    if (err?.code === 11000) throw new ApiError("A template with this name already exists.", 409);
    throw err;
  }
}, { permission: "settings:update" });
