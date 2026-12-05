import PageHeader from "@/components/ui/PageHeader";
import ProfileForm from "@/components/clinic/ProfileForm";
import { requirePermission } from "@/lib/auth/guards";
import { can } from "@/lib/auth/permissions";
import { getOwnClinic } from "@/lib/clinic/queries";
import { notFound } from "next/navigation";

export const metadata = { title: "Clinic profile" };
export const dynamic = "force-dynamic";

// Clinic admin: edit the clinic's name, contact details and address.
export default async function ClinicProfilePage() {
  const user = await requirePermission("clinic:view");
  const clinic = await getOwnClinic(user);
  if (!clinic) notFound();

  return (
    <>
      <PageHeader title="Clinic profile" description="Details about your clinic. They appear on prescriptions and invoices in later versions." />
      <section className="panel">
        <ProfileForm clinic={clinic} canEdit={can(user.role, "clinic:update")} />
      </section>
    </>
  );
}
