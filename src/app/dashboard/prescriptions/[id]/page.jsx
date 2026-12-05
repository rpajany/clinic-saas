import Link from "next/link";
import { notFound } from "next/navigation";
import PageHeader from "@/components/ui/PageHeader";
import { StateBadge } from "@/components/ui/StatusBadge";
import PrescriptionForm from "@/components/prescriptions/PrescriptionForm";
import PrescriptionSheet from "@/components/prescriptions/PrescriptionSheet";
import CancelPrescriptionButton from "@/components/prescriptions/CancelPrescriptionButton";
import { requirePermission } from "@/lib/auth/guards";
import { getMedicineSuggestions, getPrescriptionDetail } from "@/lib/prescriptions/queries";

export const metadata = { title: "Prescription" };
export const dynamic = "force-dynamic";

// A draft is edited here by its doctor; an issued prescription is shown as it prints.
export default async function PrescriptionPage({ params }) {
  const user = await requirePermission("prescriptions:view");
  const { id } = await params;
  const detail = await getPrescriptionDetail(user, id);
  if (!detail) notFound();
  const { rx, patient, canEdit, canCancel, doctorName, diagnoses } = detail;

  return (
    <>
      <p className="breadcrumb"><Link href="/dashboard/prescriptions">Prescriptions</Link> / {rx.number || "Draft"}</p>
      <PageHeader title={rx.number || "Draft prescription"} description={`${patient.name}, ${patient.patientNumber}. Doctor: ${doctorName}`}>
        <div className="button-row">
          <StateBadge status={rx.status} />
          <Link href={`/dashboard/consultations/${rx.consultationId}`} className="btn btn-ghost">Consultation</Link>
          {rx.status !== "draft" ? <Link href={`/dashboard/patients/${rx.patientId}`} className="btn btn-ghost">Patient</Link> : null}
        </div>
      </PageHeader>

      {canEdit ? (
        <>
          <PrescriptionForm
            consultationId={rx.consultationId}
            prescription={{ id: rx.id, items: rx.items, notes: rx.notes }}
            patient={patient}
            diagnoses={diagnoses}
            suggestions={await getMedicineSuggestions(user)}
          />
          <div className="detail-actions"><CancelPrescriptionButton prescriptionId={rx.id} draft /></div>
        </>
      ) : (
        <>
          <section className="panel">
            <div className="button-row">
              <Link href={`/print/prescriptions/${rx.id}?auto=1`} target="_blank" rel="noopener noreferrer" className="btn btn-primary">Print</Link>
              <a href={`/api/prescriptions/${rx.id}/pdf`} className="btn btn-ghost">Download PDF</a>
              {canCancel && rx.status === "issued" ? <CancelPrescriptionButton prescriptionId={rx.id} /> : null}
            </div>
            <p className="muted small">The printed copy always matches what was issued, even if the clinic or doctor details change later. To correct a mistake, cancel this prescription and issue a new one. The PDF file draws Latin letters only; for names in other scripts use Print.</p>
          </section>
          {rx.snapshot ? <div className="rxs-wrap"><PrescriptionSheet rx={rx} paper={rx.snapshot.print?.paper || "a4"} /></div> : null}
        </>
      )}
    </>
  );
}
