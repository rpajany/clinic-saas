import Link from "next/link";
import PageHeader from "@/components/ui/PageHeader";
import StatusBadge from "@/components/ui/StatusBadge";
import { requirePermission } from "@/lib/auth/guards";
import { can } from "@/lib/auth/permissions";
import { listDoctors } from "@/lib/doctors/queries";
import { formatMoney } from "@/lib/format";
import { WEEK_DAYS } from "@/config/clinic-options";

export const metadata = { title: "Doctors" };
export const dynamic = "force-dynamic";

const DAY_SHORT = Object.fromEntries(WEEK_DAYS.map((d) => [d.key, d.label.slice(0, 3)]));

// Doctors of the clinic. Doctor accounts are added on the Staff page.
export default async function DoctorsPage() {
  const user = await requirePermission("doctors:view");
  const { doctors, currency } = await listDoctors(user);

  return (
    <>
      <PageHeader title="Doctors" description="Profiles and weekly schedules. Add a doctor from the Staff page by giving someone the Doctor role.">
        {can(user.role, "users:create") ? <Link href="/dashboard/staff" className="btn btn-ghost">Add a doctor</Link> : null}
      </PageHeader>

      <section className="panel">
        {doctors.length === 0 ? (
          <p className="muted">No doctors yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Doctor</th><th>Branches</th><th>Fee</th><th>Working days</th><th>Status</th></tr></thead>
              <tbody>
                {doctors.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <Link href={`/dashboard/doctors/${d.id}`} className="table-link">{d.name}</Link>
                      <small className="muted block">{d.specialty || "Specialty not set"}</small>
                    </td>
                    <td>{d.branchNames.join(", ") || "-"}</td>
                    <td>{formatMoney(d.consultationFee, currency)}</td>
                    <td>{d.workingDays.length ? d.workingDays.map((k) => DAY_SHORT[k]).join(", ") : <span className="muted">Schedule not set</span>}</td>
                    <td>
                      {!d.isActive ? <StatusBadge tone="danger">Off</StatusBadge> : d.isAcceptingAppointments ? <StatusBadge tone="done">Accepting</StatusBadge> : <StatusBadge tone="planned">Not accepting</StatusBadge>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
