import { ok } from "@/lib/api-response";
import { apiRoute } from "@/lib/api-handler";
import { buildSearchFilter, formatAge, fullName } from "@/lib/patients/utils";
import { scopeToClinic } from "@/lib/tenant/scope";
import Patient from "@/models/Patient";

export const dynamic = "force-dynamic";

// GET /api/patients/search?q=asha  - up to 8 active patients of the clinic, for the patient pickers.
export const GET = apiRoute(async ({ request, user }) => {
  const q = String(new URL(request.url).searchParams.get("q") ?? "").slice(0, 80);
  if (q.trim().length < 2) return ok({ patients: [] });

  const patients = await Patient.find(scopeToClinic(user, { isActive: true, ...buildSearchFilter(q) }))
    .sort({ createdAt: -1 })
    .limit(8)
    .select("patientNumber firstName lastName phone dateOfBirth")
    .lean();

  return ok({
    patients: patients.map((p) => ({
      id: String(p._id),
      patientNumber: p.patientNumber,
      name: fullName(p),
      phone: p.phone || "",
      age: formatAge(p.dateOfBirth),
    })),
  });
}, { permission: "patients:view" });
