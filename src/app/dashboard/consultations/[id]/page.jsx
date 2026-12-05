import Link from "next/link";
import { notFound } from "next/navigation";
import PageHeader from "@/components/ui/PageHeader";
import { StateBadge } from "@/components/ui/StatusBadge";
import ConsultationForm from "@/components/consultations/ConsultationForm";
import ConsultationRecord from "@/components/consultations/ConsultationRecord";
import AddendumForm from "@/components/consultations/AddendumForm";
import PatientSummary from "@/components/consultations/PatientSummary";
import PrescriptionList from "@/components/prescriptions/PrescriptionList";
import { requirePermission } from "@/lib/auth/guards";
import { can } from "@/lib/auth/permissions";
import { getConsultationScreen } from "@/lib/consultations/queries";
import { listConsultationPrescriptions } from "@/lib/prescriptions/queries";
import { getClinicClock } from "@/lib/appointments/service";
import { formatLongDate } from "@/lib/format";

export const metadata = { title: "Consultation" };
export const dynamic = "force-dynamic";

// One consultation: the doctor's form while it is a draft, the locked record once finalized.
export default async function ConsultationPage({ params }) {
  const user = await requirePermission("consultations:view");
  const { id } = await params;
  const screen = await getConsultationScreen(user, id);
  if (!screen) notFound();

  const { consultation: c, patient, appointment, editable, templates, previous } = screen;
  const clock = await getClinicClock(user.clinicId);
  const prescriptions = can(user.role, "prescriptions:view") ? await listConsultationPrescriptions(user, c.id) : [];
  const canPrescribe = screen.isOwner && can(user.role, "prescriptions:create");

  // After finalizing, offer to book the follow-up the doctor asked for.
  const followUp = c.followUpDate && screen.isOwner && can(user.role, "appointments:create")
    ? `/dashboard/appointments/new?patientId=${c.patientId}&doctorId=${c.doctorId}&date=${c.followUpDate}`
    : null;

  return (
    <>
      <p className="breadcrumb"><Link href="/dashboard/consultations">Consultations</Link> / {patient?.name || "Patient"}</p>
      <PageHeader title={patient?.name || "Consultation"} description={`${formatLongDate(c.date)}, with ${c.doctorName}`}>
        <div className="button-row">
          <StateBadge status={c.status} />
          {followUp ? <Link href={followUp} className="btn btn-primary">Book follow-up</Link> : null}
          <Link href={`/dashboard/appointments/${c.appointmentId}`} className="btn btn-ghost">Appointment</Link>
        </div>
      </PageHeader>

      {editable ? (
        <ConsultationForm consultation={c} patient={patient} appointment={appointment} templates={templates} previous={previous} prescriptions={prescriptions} canPrescribe={canPrescribe} />
      ) : (
        <div className="consult-layout">
          <div className="consult-main">
            <ConsultationRecord consultation={c} timezone={clock.timezone} />
            {screen.canAddAddendum ? <section className="panel"><AddendumForm consultationId={c.id} /></section> : null}
          </div>
          <aside className="consult-side">
            <section className="panel"><h2>Patient</h2><PatientSummary patient={patient} appointment={appointment} /></section>
            <section className="panel"><h2>Prescriptions</h2><PrescriptionList items={prescriptions} canCreate={canPrescribe} consultationId={c.id} /></section>
          </aside>
        </div>
      )}
    </>
  );
}
