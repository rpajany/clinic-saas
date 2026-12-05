import ConsultationTemplate from "@/models/ConsultationTemplate";
import { DEFAULT_TEMPLATES } from "@/lib/consultations/templates";

/**
 * Gives a clinic the standard templates the first time it needs them.
 * If the clinic already has templates (even edited or switched off) nothing is added.
 */
export async function ensureDefaultTemplates(clinicId) {
  if ((await ConsultationTemplate.countDocuments({ clinicId })) > 0) return;
  try {
    await ConsultationTemplate.insertMany(DEFAULT_TEMPLATES.map((t) => ({ ...t, clinicId })), { ordered: false });
  } catch (error) {
    // Two requests at once both tried to add them: the other one won. That is fine.
    if (error?.code !== 11000) throw error;
  }
}
