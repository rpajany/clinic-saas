import Link from "next/link";
import PageHeader from "@/components/ui/PageHeader";
import StatusBadge, { StateBadge } from "@/components/ui/StatusBadge";
import AppointmentActions from "@/components/appointments/AppointmentActions";
import { requirePermission } from "@/lib/auth/guards";
import { can } from "@/lib/auth/permissions";
import { getAgenda } from "@/lib/appointments/queries";
import { addDaysToDate } from "@/lib/appointments/time";
import { formatLongDate } from "@/lib/format";

export const metadata = { title: "Appointments" };
export const dynamic = "force-dynamic";

// Calendar: one day at a time for the branch chosen in the top bar, with a week strip above.
export default async function AppointmentsPage({ searchParams }) {
  const user = await requirePermission("appointments:view");
  const { date = "", doctor = "" } = await searchParams;
  const agenda = await getAgenda(user, { date: String(date), doctorId: String(doctor) });
  const canCreate = can(user.role, "appointments:create");

  const doctorQuery = agenda.doctors.some((d) => d.id === doctor) ? `&doctor=${encodeURIComponent(doctor)}` : "";
  const link = (d) => `/dashboard/appointments?date=${d}${doctorQuery}`;

  return (
    <>
      <PageHeader title="Appointments" description={agenda.branchName ? `Branch: ${agenda.branchName}. Change the branch from the top bar.` : "Calendar"}>
        <div className="button-row">
          <Link href="/dashboard/queue" className="btn btn-ghost">Open queue</Link>
          {canCreate ? <Link href="/dashboard/appointments/new" className="btn btn-primary">Book appointment</Link> : null}
        </div>
      </PageHeader>

      {agenda.noBranch ? (
        <section className="panel"><p className="muted">You are not assigned to an active branch yet, so there is no calendar to show.</p></section>
      ) : (
        <>
          <section className="panel">
            <div className="day-nav">
              <Link className="btn btn-ghost btn-small" href={link(addDaysToDate(agenda.date, -1))}>Previous day</Link>
              <Link className="btn btn-ghost btn-small" href={link(agenda.today)}>Today</Link>
              <Link className="btn btn-ghost btn-small" href={link(addDaysToDate(agenda.date, 1))}>Next day</Link>
              <strong className="day-title">{formatLongDate(agenda.date)}</strong>
              <form method="get" className="day-jump">
                <input type="date" name="date" defaultValue={agenda.date} aria-label="Jump to date" />
                {doctorQuery ? <input type="hidden" name="doctor" value={doctor} /> : null}
                <select name="doctor" defaultValue={doctorQuery ? doctor : ""} aria-label="Doctor" disabled={Boolean(doctorQuery)}>
                  <option value="">All doctors</option>
                  {agenda.doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
                <button type="submit" className="btn btn-ghost btn-small">Go</button>
              </form>
            </div>

            <div className="doctor-filter">
              <Link className={`chip ${!doctorQuery ? "chip-on" : ""}`} href={`/dashboard/appointments?date=${agenda.date}`}>All doctors</Link>
              {agenda.doctors.map((d) => (
                <Link key={d.id} className={`chip ${doctor === d.id ? "chip-on" : ""}`} href={`/dashboard/appointments?date=${agenda.date}&doctor=${d.id}`}>{d.name}</Link>
              ))}
            </div>

            <div className="week-strip" role="navigation" aria-label="Week">
              {agenda.week.map((d) => (
                <Link key={d.date} href={link(d.date)} className={`week-day ${d.isSelected ? "week-day-on" : ""} ${d.isToday ? "week-day-today" : ""}`} aria-current={d.isSelected ? "date" : undefined}>
                  <small>{d.label}</small>
                  <strong>{d.dayOfMonth}</strong>
                  <span>{d.count ? `${d.count} appt${d.count === 1 ? "" : "s"}` : "free"}</span>
                </Link>
              ))}
            </div>
          </section>

          <section className="panel">
            {agenda.appointments.length === 0 ? (
              <p className="muted">No appointments on this day.</p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Time</th><th>Patient</th><th>Doctor</th><th>Reason</th><th>Status</th><th></th></tr></thead>
                  <tbody>
                    {agenda.appointments.map((a) => (
                      <tr key={a.id}>
                        <td>
                          <Link href={`/dashboard/appointments/${a.id}`} className="table-link">{a.time}</Link>
                          {a.type === "walk_in" ? <> <StatusBadge tone="info">Walk-in</StatusBadge></> : null}
                          {a.token ? <small className="muted block">Token #{a.token}</small> : null}
                        </td>
                        <td>
                          <Link href={`/dashboard/patients/${a.patientId}`} className="table-link">{a.patientName}</Link>
                          <small className="muted block">{a.patientNumber}</small>
                        </td>
                        <td>{a.doctorName}</td>
                        <td>{a.reason || "-"}</td>
                        <td><StateBadge status={a.status} /></td>
                        <td className="row-actions"><AppointmentActions appointmentId={a.id} actions={a.actions} patientName={a.patientName} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}
