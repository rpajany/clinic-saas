import Link from "next/link";
import { notFound } from "next/navigation";
import PageHeader from "@/components/ui/PageHeader";
import PrescriptionForm from "@/components/prescriptions/PrescriptionForm";
import { requirePermission } from "@/lib/auth/guards";
import { getMedicineSuggestions, getPrescribingContext } from "@/lib/prescriptions/queries";

export const metadata = { title: "New prescription" };
export const dynamic = "force-dynamic";

// Write a prescription for a consultation (only its doctor can).
export default async function NewPrescriptionPage({ searchParams }) {
  const user = await requirePermission("prescriptions:create");
  const { consultationId = "" } = await searchParams;
  const context = await getPrescribingContext(user, String(consultationId));
  if (!context) notFound();
  const suggestions = await getMedicineSuggestions(user);

  return (
    <>
      <p className="breadcrumb"><Link href={`/dashboard/consultations/${context.consultationId}`}>Consultation</Link> / New prescription</p>
      <PageHeader title="New prescription" description="Add the medicines, then save a draft or issue it. An issued prescription is locked." />
      <PrescriptionForm consultationId={context.consultationId} patient={context.patient} diagnoses={context.diagnoses} suggestions={suggestions} />
    </>
  );
}
