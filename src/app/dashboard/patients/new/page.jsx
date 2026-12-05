import Link from "next/link";
import PageHeader from "@/components/ui/PageHeader";
import PatientForm from "@/components/patients/PatientForm";
import { requirePermission } from "@/lib/auth/guards";

export const metadata = { title: "Register patient" };
export const dynamic = "force-dynamic";

export default async function NewPatientPage() {
  await requirePermission("patients:create");
  return (
    <>
      <p className="breadcrumb"><Link href="/dashboard/patients">Patients</Link> / Register</p>
      <PageHeader title="Register patient" description="Only the first name is required. A patient number is created automatically." />
      <section className="panel">
        <PatientForm mode="create" />
      </section>
    </>
  );
}
