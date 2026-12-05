import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, parseObjectId, readJson } from "@/lib/api-handler";
import { assertWithinLimit } from "@/lib/subscription/limits";
import { parseBranchInput } from "@/lib/clinic/input";
import { scopeToClinic } from "@/lib/tenant/scope";
import Branch from "@/models/Branch";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/branches/:id
 *   { action: "setMain" }                      make this the main branch
 *   { action: "setActive", isActive: true|false }  switch on / off
 *   { name, code, phone, ... }                 edit the details
 * The branch is looked up with the user's clinicId, so another clinic's branch can never be changed.
 */
export const PATCH = apiRoute(async ({ request, user, params }) => {
  const id = parseObjectId(params.id, "branch id");
  const body = await readJson(request);

  const branch = await Branch.findOne(scopeToClinic(user, { _id: id }));
  if (!branch) throw new ApiError("Branch not found.", 404);

  // --- Switch on or off ---
  if (body.action === "setActive") {
    const turnOn = body.isActive === true;
    if (!turnOn && branch.isMain) throw new ApiError("The main branch cannot be switched off. Make another branch the main one first.", 409);
    if (turnOn && !branch.isActive) {
      const used = await Branch.countDocuments(scopeToClinic(user, { isActive: true }));
      assertWithinLimit(user, "branches", used);
    }
    branch.isActive = turnOn;
    await branch.save();
    return ok({ branch: { id: String(branch._id), isActive: branch.isActive } });
  }

  // --- Make main ---
  if (body.action === "setMain") {
    if (!branch.isActive) {
      const used = await Branch.countDocuments(scopeToClinic(user, { isActive: true }));
      assertWithinLimit(user, "branches", used);
      branch.isActive = true;
    }
    branch.isMain = true;
    await branch.save();
    // Only one main branch per clinic.
    await Branch.updateMany(scopeToClinic(user, { _id: { $ne: branch._id } }), { isMain: false });
    return ok({ branch: { id: String(branch._id), isMain: true } });
  }

  // --- Edit details ---
  const { value, error } = parseBranchInput(body);
  if (error) throw new ApiError(error, 400);

  if (value.code && value.code !== branch.code) {
    const clash = await Branch.exists(scopeToClinic(user, { code: value.code, _id: { $ne: branch._id } }));
    if (clash) throw new ApiError("This branch code is already used. Choose another.", 409);
    branch.code = value.code;
  }
  branch.name = value.name;
  branch.phone = value.phone;
  branch.email = value.email;
  branch.address = value.address;
  await branch.save();
  return ok({ branch: { id: String(branch._id), name: branch.name } });
}, { permission: "branches:update" });
