import Link from "next/link";
import { notFound } from "next/navigation";
import PageHeader from "@/components/ui/PageHeader";
import PatientForm from "@/components/patients/PatientForm";
import { requirePermission } from "@/lib/auth/guards";
import { getPatientDetail } from "@/lib/patients/queries";
import { fullName } from "@/lib/patients/utils";

export const metadata = { title: "Edit patient" };
export const dynamic = "force-dynamic";

export default async function EditPatientPage({ params }) {
  const user = await requirePermission("patients:update");
  const { id } = await params;
  const detail = await getPatientDetail(user, id);
  if (!detail) notFound();

  const { patient } = detail;
  // If only an age was recorded, show that age in the form.
  let ageNow = "";
  if (patient.dobEstimated && patient.dateOfBirth) {
    ageNow = String(new Date().getUTCFullYear() - new Date(patient.dateOfBirth).getUTCFullYear());
  }

  return (
    <>
      <p className="breadcrumb">
        <Link href="/dashboard/patients">Patients</Link> / <Link href={`/dashboard/patients/${patient.id}`}>{fullName(patient)}</Link> / Edit
      </p>
      <PageHeader title="Edit patient" description={`Patient number ${patient.patientNumber}`} />
      <section className="panel">
        <PatientForm mode="edit" patient={patient} ageNow={ageNow} />
      </section>
    </>
  );
}
