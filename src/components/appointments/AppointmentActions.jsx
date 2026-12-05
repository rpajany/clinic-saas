"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";
import { ACTION_LABELS } from "@/lib/appointments/rules";

const PRIMARY = new Set(["checkIn", "start", "complete"]);
const DANGER = new Set(["cancel", "noShow"]);

// Buttons for what can be done to an appointment right now. The list comes from the server
// (src/lib/appointments/rules.js) and the API checks it again.
export default function AppointmentActions({ appointmentId, actions, patientName, linkReschedule = true }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(action) {
    const body = { action };
    if (action === "cancel") {
      const reason = window.prompt(`Cancel the appointment for ${patientName}?\nReason (optional):`);
      if (reason === null) return;
      body.reason = reason;
    }
    if (action === "noShow" && !window.confirm(`Mark ${patientName} as a no-show?`)) return;

    setBusy(true); setError("");
    const result = await sendJson(`/api/appointments/${appointmentId}`, "PATCH", body);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    router.refresh();
  }

  if (!actions || actions.length === 0) return null;

  return (
    <div className="appt-actions">
      {actions.map((action) => {
        if (action === "reschedule") {
          return linkReschedule ? (
            <Link key={action} href={`/dashboard/appointments/${appointmentId}#reschedule`} className="btn-link">Reschedule</Link>
          ) : null;
        }
        const cls = PRIMARY.has(action) ? "btn btn-primary btn-small" : DANGER.has(action) ? "btn-link btn-link-danger" : "btn btn-ghost btn-small";
        return (
          <button key={action} type="button" className={cls} onClick={() => run(action)} disabled={busy}>
            {ACTION_LABELS[action]}
          </button>
        );
      })}
      {error ? <p className="form-error" role="alert">{error}</p> : null}
    </div>
  );
}
