import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, parseObjectId, readJson } from "@/lib/api-handler";
import { ROLES } from "@/config/constants";
import { parseDoctorProfileInput } from "@/lib/doctors/input";
import { canManageTarget } from "@/lib/staff/rules";
import { scopeToClinic } from "@/lib/tenant/scope";
import User from "@/models/User";
import DoctorProfile from "@/models/DoctorProfile";

export const dynamic = "force-dynamic";

// PATCH /api/doctors/:id  - save a doctor's profile (:id is the doctor's user id).
// Clinic admins can edit every doctor; branch managers only doctors who share one of their branches.
export const PATCH = apiRoute(async ({ request, user, params }) => {
  const id = parseObjectId(params.id, "doctor id");
  const { value, error } = parseDoctorProfileInput(await readJson(request));
  if (error) throw new ApiError(error, 400);

  const doctor = await User.findOne(scopeToClinic(user, { _id: id, role: ROLES.DOCTOR })).lean();
  if (!doctor) throw new ApiError("Doctor not found.", 404);
  if (!canManageTarget(user, doctor)) throw new ApiError("You cannot edit this doctor.", 403);

  await DoctorProfile.findOneAndUpdate(
    { clinicId: user.clinicId, userId: id },
    { $set: value, $setOnInsert: { clinicId: user.clinicId, userId: id } },
    { upsert: true }
  );
  return ok({ saved: true });
}, { permission: "doctors:update" });
