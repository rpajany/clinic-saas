import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, parseObjectId, readJson } from "@/lib/api-handler";
import { ROLES } from "@/config/constants";
import { parseLeavesInput, parseScheduleInput } from "@/lib/doctors/input";
import { canManageTarget } from "@/lib/staff/rules";
import { scopeToClinic } from "@/lib/tenant/scope";
import User from "@/models/User";
import Branch from "@/models/Branch";
import DoctorProfile from "@/models/DoctorProfile";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/doctors/:id/schedule   body: { blocks: [{ branchId, day, start, end }], leaves: [{ from, to, reason }] }
 * Replaces the weekly schedule and the time-off list.
 * A doctor can only be scheduled in active branches the doctor is assigned to.
 */
export const PATCH = apiRoute(async ({ request, user, params }) => {
  const id = parseObjectId(params.id, "doctor id");
  const body = await readJson(request);

  const doctor = await User.findOne(scopeToClinic(user, { _id: id, role: ROLES.DOCTOR })).lean();
  if (!doctor) throw new ApiError("Doctor not found.", 404);
  if (!canManageTarget(user, doctor)) throw new ApiError("You cannot edit this doctor.", 403);

  const branches = await Branch.find(scopeToClinic(user, { _id: { $in: doctor.branchIds || [] }, isActive: true })).select("_id").lean();
  const schedule = parseScheduleInput(body.blocks, branches.map((b) => String(b._id)));
  if (schedule.error) throw new ApiError(schedule.error, 400);
  const leaves = parseLeavesInput(body.leaves);
  if (leaves.error) throw new ApiError(leaves.error, 400);

  await DoctorProfile.findOneAndUpdate(
    { clinicId: user.clinicId, userId: id },
    { $set: { schedule: schedule.value, leaves: leaves.value }, $setOnInsert: { clinicId: user.clinicId, userId: id } },
    { upsert: true }
  );
  return ok({ saved: true });
}, { permission: "doctors:update" });
