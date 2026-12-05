import Link from "next/link";
import { notFound } from "next/navigation";
import PageHeader from "@/components/ui/PageHeader";
import StatusBadge from "@/components/ui/StatusBadge";
import DoctorProfileForm from "@/components/doctors/DoctorProfileForm";
import ScheduleEditor from "@/components/doctors/ScheduleEditor";
import { requirePermission } from "@/lib/auth/guards";
import { can } from "@/lib/auth/permissions";
import { getDoctorDetail } from "@/lib/doctors/queries";
import { canManageTarget } from "@/lib/staff/rules";

export const metadata = { title: "Doctor" };
export const dynamic = "force-dynamic";

// One doctor: profile and weekly schedule.
export default async function DoctorPage({ params }) {
  const user = await requirePermission("doctors:view");
  const { id } = await params;
  const detail = await getDoctorDetail(user, id);
  if (!detail) notFound();

  const { doctor, profile, schedule, leaves, branches, clinic } = detail;
  // The screen is editable only for people who may edit this doctor (the API checks again).
  const canEdit = can(user.role, "doctors:update") && canManageTarget(user, { role: "doctor", branchIds: doctor.branchIds });

  return (
    <>
      <p className="breadcrumb"><Link href="/dashboard/doctors">Doctors</Link> / {doctor.name}</p>
      <PageHeader title={doctor.name} description={doctor.email}>
        {!doctor.isActive ? <StatusBadge tone="danger">Off</StatusBadge> : null}
      </PageHeader>

      <section className="panel">
        <h2>Profile</h2>
        <DoctorProfileForm doctorId={doctor.id} profile={profile} currency={clinic.currency} clinicSlotMinutes={clinic.slotMinutes} canEdit={canEdit} />
      </section>

      <section className="panel">
        <h2>Weekly schedule</h2>
        <p className="muted small">Appointments (V7) are offered only inside these hours. Clinic hours: {clinic.openTime} to {clinic.closeTime}.</p>
        <ScheduleEditor
          doctorId={doctor.id}
          branches={branches}
          initialBlocks={schedule}
          initialLeaves={leaves}
          clinic={clinic}
          canEdit={canEdit}
        />
      </section>
    </>
  );
}
