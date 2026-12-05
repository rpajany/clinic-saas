import PageHeader from "@/components/ui/PageHeader";
import StaffManager from "@/components/staff/StaffManager";
import { requirePermission } from "@/lib/auth/guards";
import { can } from "@/lib/auth/permissions";
import { listStaff, listActiveBranches, countActiveUsers } from "@/lib/staff/queries";
import { allowedBranchIds, assignableRoles } from "@/lib/staff/rules";
import { ROLE_LABELS } from "@/config/constants";

export const metadata = { title: "Staff" };
export const dynamic = "force-dynamic";

// Staff accounts: add people, give them a role and branches, reset passwords, switch accounts off.
export default async function StaffPage() {
  const user = await requirePermission("users:view");
  const [staff, activeBranches, used] = await Promise.all([listStaff(user), listActiveBranches(user), countActiveUsers(user)]);

  // Only offer the branches and roles this person is allowed to hand out.
  const allowed = new Set(allowedBranchIds(user, activeBranches.map((b) => b.id)));
  const branches = activeBranches.filter((b) => allowed.has(b.id));
  const roles = assignableRoles(user.role).map((value) => ({ value, label: ROLE_LABELS[value] }));

  return (
    <>
      <PageHeader title="Staff" description="Everyone who can sign in to your clinic. New people get a temporary password and choose their own at first sign in." />
      <StaffManager
        staff={staff}
        branches={branches}
        roles={roles}
        usage={{ used, max: user.subscription?.limits?.maxUsers ?? 1 }}
        canCreate={can(user.role, "users:create") && roles.length > 0}
        canUpdate={can(user.role, "users:update")}
      />
    </>
  );
}
