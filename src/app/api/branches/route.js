import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, readJson } from "@/lib/api-handler";
import { assertWithinLimit } from "@/lib/subscription/limits";
import { parseBranchInput } from "@/lib/clinic/input";
import { scopeToClinic } from "@/lib/tenant/scope";
import Branch from "@/models/Branch";

export const dynamic = "force-dynamic";

// POST /api/branches  - add a branch to the signed-in user's clinic.
// The plan's branch limit is checked first (only active branches are counted).
export const POST = apiRoute(async ({ request, user }) => {
  const { value, error } = parseBranchInput(await readJson(request));
  if (error) throw new ApiError(error, 400);

  const used = await Branch.countDocuments(scopeToClinic(user, { isActive: true }));
  assertWithinLimit(user, "branches", used);

  const existing = await Branch.find(scopeToClinic(user)).select("code").lean();
  const taken = new Set(existing.map((b) => b.code));

  // No code typed? Make one: BR2, BR3 ...
  let code = value.code;
  if (!code) {
    let n = existing.length + 1;
    while (taken.has(`BR${n}`)) n++;
    code = `BR${n}`;
  } else if (taken.has(code)) {
    throw new ApiError("This branch code is already used. Choose another.", 409);
  }

  const branch = await Branch.create({ ...value, code, clinicId: user.clinicId, isMain: false });
  return ok({ branch: { id: String(branch._id), name: branch.name, code: branch.code } }, 201);
}, { permission: "branches:create" });
