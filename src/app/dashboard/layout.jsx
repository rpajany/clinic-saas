import { redirect } from "next/navigation";
import DashboardShell from "@/components/layout/DashboardShell";
import SubscriptionBanner from "@/components/ui/SubscriptionBanner";
import { getCurrentUser } from "@/lib/auth/session";
import { env } from "@/config/env";
import { ROLE_LABELS } from "@/config/constants";

// Every page under /dashboard gets the sidebar and top bar,
// and is only shown to a signed-in user.
export default async function DashboardLayout({ children }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <DashboardShell
      appName={env.appName}
      deploymentMode={env.deploymentMode}
      user={{
        name: user.name,
        clinicName: user.clinicName,
        roleLabel: ROLE_LABELS[user.role] || user.role,
        branches: user.branches,
        currentBranchId: user.currentBranchId,
      }}
      permissions={user.permissions}
    >
      <SubscriptionBanner subscription={user.subscription} />
      {children}
    </DashboardShell>
  );
}
