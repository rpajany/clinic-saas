import { notFound, redirect } from "next/navigation";
import PrescriptionSheet from "@/components/prescriptions/PrescriptionSheet";
import PrintBar from "@/components/prescriptions/PrintBar";
import { getCurrentUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { getPrescriptionForPrint } from "@/lib/prescriptions/queries";

export const metadata = { title: "Print prescription" };
export const dynamic = "force-dynamic";

/**
 * Clean page for printing a prescription (no menu). Browsers draw every script, so this is the right
 * way to print for names in Tamil, Arabic and other scripts. It needs the same access as the PDF.
 */
export default async function PrintPrescriptionPage({ params, searchParams }) {
  const { id } = await params;
  const { paper: paperParam, auto } = await searchParams;

  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/print/prescriptions/${id}`)}`);
  if (user.mustChangePassword) redirect("/dashboard/account");
  if (!can(user.role, "prescriptions:view")) redirect("/dashboard");
  if (user.subscription?.isBlocked) return <main className="tv"><p className="tv-message">The subscription has expired. Please contact support.</p></main>;

  const rx = await getPrescriptionForPrint(user, id);
  if (!rx) notFound();
  const paper = ["a4", "a5"].includes(paperParam) ? paperParam : rx.snapshot.print?.paper || "a4";

  return (
    <div className="print-page">
      {/* Sets the paper size and margins used by the browser's print dialog. */}
      <style>{`@page { size: ${paper.toUpperCase()}; margin: 10mm; }`}</style>
      <PrintBar id={rx.id} number={rx.number} paper={paper} auto={auto === "1"} backHref={`/dashboard/prescriptions/${rx.id}`} />
      <PrescriptionSheet rx={rx} paper={paper} />
    </div>
  );
}
