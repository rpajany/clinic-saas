import Clinic from "@/models/Clinic";
import Branch from "@/models/Branch";
import { mergeSettings } from "@/config/clinic-options";
import { plain } from "@/lib/platform/queries";
import { scopeToClinic } from "@/lib/tenant/scope";

/** Profile + settings of the signed-in user's own clinic. */
export async function getOwnClinic(user) {
  const clinic = await Clinic.findById(user.clinicId).lean();
  if (!clinic) return null;
  return plain({
    id: String(clinic._id),
    name: clinic.name,
    email: clinic.email || "",
    phone: clinic.phone || "",
    website: clinic.website || "",
    registrationNumber: clinic.registrationNumber || "",
    taxNumber: clinic.taxNumber || "",
    address: {
      line1: "", line2: "", city: "", state: "", postalCode: "", country: "",
      ...(clinic.address || {}),
    },
    settings: mergeSettings(clinic.settings),
  });
}

/** All branches of the signed-in user's clinic (active ones first). */
export async function listOwnBranches(user) {
  const branches = await Branch.find(scopeToClinic(user)).sort({ isActive: -1, isMain: -1, name: 1 }).lean();
  return plain(
    branches.map((b) => ({
      id: String(b._id),
      name: b.name,
      code: b.code || "",
      phone: b.phone || "",
      email: b.email || "",
      isMain: Boolean(b.isMain),
      isActive: b.isActive !== false,
      address: { line1: "", line2: "", city: "", state: "", postalCode: "", country: "", ...(b.address || {}) },
    }))
  );
}
