import Link from "next/link";
import PageHeader from "@/components/ui/PageHeader";
import BookingForm from "@/components/appointments/BookingForm";
import { requirePermission } from "@/lib/auth/guards";
import { can } from "@/lib/auth/permissions";
import { MAX_ADVANCE_DAYS } from "@/config/appointment-options";
import { listBookableDoctors } from "@/lib/appointments/queries";
import { getClinicClock } from "@/lib/appointments/service";
import { addDaysToDate } from "@/lib/appointments/time";
import { fullName } from "@/lib/patients/utils";
import { scopeToClinic } from "@/lib/tenant/scope";
import { isObjectId } from "@/lib/validators";
import Patient from "@/models/Patient";

export const metadata = { title: "Book appointment" };
export const dynamic = "force-dynamic";

export default async function NewAppointmentPage({ searchParams }) {
  const user = await requirePermission("appointments:create");
  const { patientId = "", doctorId = "", date = "" } = await searchParams;
  const [clock, doctors] = await Promise.all([getClinicClock(user.clinicId), listBookableDoctors(user)]);

  // Coming from a patient's page? Start with that patient chosen.
  let initialPatient = null;
  if (isObjectId(patientId)) {
    const p = await Patient.findOne(scopeToClinic(user, { _id: patientId, isActive: true })).select("firstName lastName patientNumber phone").lean();
    if (p) initialPatient = { id: String(p._id), patientNumber: p.patientNumber, name: fullName(p), phone: p.phone || "" };
  }

  const branchName = user.branches.find((b) => b.id === user.currentBranchId)?.name;

  return (
    <>
      <p className="breadcrumb"><Link href="/dashboard/appointments">Appointments</Link> / Book</p>
      <PageHeader title="Book appointment" description={branchName ? `Booking at ${branchName}. Change the branch from the top bar.` : ""} />
      <section className="panel">
        {!user.currentBranchId ? (
          <p className="muted">You are not assigned to an active branch yet.</p>
        ) : doctors.length === 0 ? (
          <p className="muted">No doctor at this branch is accepting appointments. Check the <Link href="/dashboard/doctors">Doctors</Link> page: a doctor needs this branch assigned and a weekly schedule.</p>
        ) : (
          <BookingForm
            doctors={doctors}
            initialPatient={initialPatient}
            initialDoctorId={String(doctorId)}
            initialDate={String(date)}
            minDate={clock.today}
            maxDate={addDaysToDate(clock.today, MAX_ADVANCE_DAYS)}
            canRegisterPatient={can(user.role, "patients:create")}
          />
        )}
      </section>
    </>
  );
}
