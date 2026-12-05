import { notFound } from "next/navigation";
import PageHeader from "@/components/ui/PageHeader";
import SettingsForm from "@/components/clinic/SettingsForm";
import { requirePermission } from "@/lib/auth/guards";
import { can } from "@/lib/auth/permissions";
import { getOwnClinic } from "@/lib/clinic/queries";
import { CURRENCIES, WEEK_DAYS, getTimezones } from "@/config/clinic-options";

export const metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

// Clinic settings: time zone, currency, working hours, slots and billing defaults.
export default async function SettingsPage() {
  const user = await requirePermission("settings:view");
  const clinic = await getOwnClinic(user);
  if (!clinic) notFound();

  return (
    <>
      <PageHeader title="Settings" description="Defaults used by appointments and billing in later versions." />
      <section className="panel">
        <SettingsForm
          settings={clinic.settings}
          timezones={getTimezones(clinic.settings.timezone)}
          currencies={CURRENCIES}
          weekDays={WEEK_DAYS}
          canEdit={can(user.role, "settings:update")}
        />
      </section>
    </>
  );
}
