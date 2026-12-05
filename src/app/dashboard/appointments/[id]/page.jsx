import Link from "next/link";
import { notFound } from "next/navigation";
import PageHeader from "@/components/ui/PageHeader";
import { StateBadge } from "@/components/ui/StatusBadge";
import AppointmentActions from "@/components/appointments/AppointmentActions";
import OpenConsultationButton from "@/components/consultations/OpenConsultationButton";
import RescheduleForm from "@/components/appointments/RescheduleForm";
import { requirePermission } from "@/lib/auth/guards";
import { MAX_ADVANCE_DAYS } from "@/config/appointment-options";
import { getAppointmentDetail } from "@/lib/appointments/queries";
import { addDaysToDate } from "@/lib/appointments/time";
import { formatDateTime, formatLongDate } from "@/lib/format";

export const metadata = { title: "Appointment" };
export const dynamic = "force-dynamic";

// One appointment: details, what happened when, and what can be done next.
export default async function AppointmentPage({ params }) {
  const user = await requirePermission("appointments:view");
  const { id } = await params;
  const detail = await getAppointmentDetail(user, id);
  if (!detail) notFound();

  const { appointment: a, actions, doctors, today, timezone, consultation, canConsult } = detail;
  const at = (value) => formatDateTime(value, timezone);

  const info = [
    { label: "Date", value: formatLongDate(a.date) },
    { label: a.type === "walk_in" ? "Arrived at" : "Time", value: a.endTime ? `${a.time} to ${a.endTime}` : a.time },
    { label: "Doctor", value: a.doctorName },
    { label: "Branch", value: a.branchName || "-" },
    { label: "Type", value: a.type === "walk_in" ? "Walk-in" : "Booked" },
    { label: "Token", value: a.token ? `#${a.token}` : "Given at check-in" },
    { label: "Reason", value: a.reason || "-" },
  ];

  // What happened, in order.
  const history = [
    { label: a.type === "walk_in" ? "Registered as walk-in" : "Booked", when: a.createdAt },
    a.checkedInAt && a.type !== "walk_in" ? { label: "Checked in", when: a.checkedInAt } : null,
    a.startedAt ? { label: "Called in to the doctor", when: a.startedAt } : null,
    a.completedAt ? { label: "Completed", when: a.completedAt } : null,
    a.cancelledAt ? { label: `Cancelled${a.cancelReason ? `: ${a.cancelReason}` : ""}`, when: a.cancelledAt } : null,
  ].filter(Boolean);

  return (
    <>
      <p className="breadcrumb"><Link href={`/dashboard/appointments?date=${a.date}`}>Appointments</Link> / {a.patientName}</p>
      <PageHeader title={a.patientName} description={`Patient number ${a.patientNumber}`}>
        <div className="button-row">
          <StateBadge status={a.status} />
          <Link href={`/dashboard/patients/${a.patientId}`} className="btn btn-ghost">Open patient</Link>
        </div>
      </PageHeader>

      <section className="panel">
        <h2>Details</h2>
        <dl className="status-grid">
          {info.map((i) => <div key={i.label} className="status-item"><dt>{i.label}</dt><dd>{i.value}</dd></div>)}
        </dl>
        {a.notes ? <p className="note-text">{a.notes}</p> : null}
        {a.reminderStatus === "pending" && a.remindAt ? <p className="muted small">A reminder is due {at(a.remindAt)}. Sending reminders arrives in V13.</p> : null}
        {actions.length > 0 || consultation || canConsult ? (
          <div className="detail-actions">
            <OpenConsultationButton appointmentId={a.id} consultation={consultation} canConsult={canConsult} status={a.status} />
            <AppointmentActions appointmentId={a.id} actions={actions} patientName={a.patientName} linkReschedule={false} />
          </div>
        ) : null}
      </section>

      <section className="panel">
        <h2>History</h2>
        <ol className="timeline">
          {history.map((h) => <li key={h.label}><strong>{h.label}</strong><small className="muted">{at(h.when)}</small></li>)}
        </ol>
      </section>

      {actions.includes("reschedule") ? (
        <section className="panel" id="reschedule">
          <h2>Reschedule</h2>
          <RescheduleForm appointment={a} doctors={doctors} minDate={today} maxDate={addDaysToDate(today, MAX_ADVANCE_DAYS)} />
        </section>
      ) : null}
    </>
  );
}
