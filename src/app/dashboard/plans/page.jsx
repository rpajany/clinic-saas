import PageHeader from "@/components/ui/PageHeader";
import PlansManager from "@/components/platform/PlansManager";
import { requirePlatformAdmin } from "@/lib/auth/guards";
import { listPlans } from "@/lib/platform/queries";

export const metadata = { title: "Plans" };
export const dynamic = "force-dynamic";

// Super Admin: create and edit subscription plans.
export default async function PlansPage() {
  await requirePlatformAdmin();
  const plans = await listPlans();

  return (
    <>
      <PageHeader title="Plans" description="Packages you offer to clinics. Limits apply to every clinic on the plan." />
      <PlansManager plans={plans} />
    </>
  );
}
