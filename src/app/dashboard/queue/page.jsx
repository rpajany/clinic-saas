import Link from "next/link";
import PageHeader from "@/components/ui/PageHeader";
import StatusBadge from "@/components/ui/StatusBadge";
import AppointmentActions from "@/components/appointments/AppointmentActions";
import OpenConsultationButton from "@/components/consultations/OpenConsultationButton";
import AutoRefresh from "@/components/appointments/AutoRefresh";
import WalkInForm from "@/components/appointments/WalkInForm";
import { requirePermission } from "@/lib/auth/guards";
import { can } from "@/lib/auth/permissions";
import { getQueue } from "@/lib/appointments/queries";
import { formatLongDate } from "@/lib/format";

export const metadata = { title: "Queue" };
export const dynamic = "force-dynamic";

// One row of the queue: token, patient, and the buttons that fit the row.
function Row({ a, children }) {
  const actions = a.actions.filter((x) => x !== "reschedule");
  return (
    <li className="queue-row">
      <div>
        <span className="token">{a.token ? `#${a.token}` : a.time}</span>
        <Link href={`/dashboard/appointments/${a.id}`} className="table-link">{a.patientName}</Link>
        {a.type === "walk_in" ? <> <StatusBadge tone="info">Walk-in</StatusBadge></> : null}
        <small className="muted block">{a.patientNumber}{a.reason ? `, ${a.reason}` : ""}</small>
      </div>
      <div>{children}<OpenConsultationButton appointmentId={a.id} consultation={a.consultation} canConsult={a.canConsult} status={a.status} /><AppointmentActions appointmentId={a.id} actions={actions} patientName={a.patientName} linkReschedule={false} /></div>
    </li>
  );
}

// Live queue for today at the current branch. Refreshes by itself every 15 seconds.
export default async function QueuePage() {
  const user = await requirePermission("appointments:view");
  const queue = await getQueue(user);
  const canCreate = can(user.role, "appointments:create");

  return (
    <>
      <PageHeader title="Queue" description={`${formatLongDate(queue.today)}${queue.branchName ? `, ${queue.branchName}` : ""}`}>
        <Link href="/queue-display" target="_blank" rel="noopener noreferrer" className="btn btn-ghost">Open waiting-room screen</Link>
      </PageHeader>
      <AutoRefresh seconds={15} />

      {queue.noBranch ? (
        <section className="panel"><p className="muted">You are not assigned to an active branch yet.</p></section>
      ) : (
        <>
          {canCreate ? (
            <details className="panel walk-in">
              <summary><strong>Register a walk-in</strong> <span className="muted small">patient without a booking</span></summary>
              <WalkInForm doctors={queue.doctorOptions} canRegisterPatient={can(user.role, "patients:create")} />
            </details>
          ) : null}

          {queue.doctors.length === 0 ? (
            <section className="panel"><p className="muted">No doctor is working at this branch today and nobody is in the queue.</p></section>
          ) : (
            <div className="queue-grid">
              {queue.doctors.map((d) => (
                <section key={d.id} className="panel queue-card">
                  <header className="queue-head">
                    <div><h2>{d.name}</h2>{d.specialty ? <small className="muted">{d.specialty}</small> : null}</div>
                    <small className="muted">{d.completed} done{d.missed ? `, ${d.missed} missed` : ""}</small>
                  </header>

                  <div className="queue-serving">
                    <small className="muted">With the doctor</small>
                    {d.serving ? <ul className="queue-list"><Row a={d.serving} /></ul> : <p className="muted">No patient right now.</p>}
                  </div>

                  <h3>Waiting ({d.waiting.length})</h3>
                  {d.waiting.length === 0 ? <p className="muted small">Nobody is waiting.</p> : (
                    <ul className="queue-list">
                      {d.waiting.map((a, i) => <Row key={a.id} a={a}>{i === 0 ? <StatusBadge tone="done">Next</StatusBadge> : null}</Row>)}
                    </ul>
                  )}

                  <h3>Booked, not arrived ({d.upcoming.length})</h3>
                  {d.upcoming.length === 0 ? <p className="muted small">None.</p> : (
                    <ul className="queue-list">{d.upcoming.map((a) => <Row key={a.id} a={a} />)}</ul>
                  )}
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
