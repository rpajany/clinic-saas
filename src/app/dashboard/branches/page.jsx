import PageHeader from "@/components/ui/PageHeader";
import BranchesManager from "@/components/clinic/BranchesManager";
import { requirePermission } from "@/lib/auth/guards";
import { can } from "@/lib/auth/permissions";
import { listOwnBranches } from "@/lib/clinic/queries";

export const metadata = { title: "Branches" };
export const dynamic = "force-dynamic";

// Branches of the clinic. Adding branches is limited by the subscription plan.
export default async function BranchesPage() {
  const user = await requirePermission("branches:view");
  const branches = await listOwnBranches(user);

  const usage = {
    used: branches.filter((b) => b.isActive).length,
    max: user.subscription?.limits?.maxBranches ?? 1,
  };

  return (
    <>
      <PageHeader title="Branches" description="Locations of your clinic. Staff choose the branch they work in from the top bar." />
      <BranchesManager
        branches={branches}
        usage={usage}
        canCreate={can(user.role, "branches:create")}
        canUpdate={can(user.role, "branches:update")}
      />
    </>
  );
}
