"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";
import PatientPicker from "./PatientPicker";

// A patient arrives without a booking: pick (or quickly register) the patient and the doctor.
// They join the queue at once and get the next token number.
export default function WalkInForm({ doctors, canRegisterPatient }) {
  const router = useRouter();
  const [patient, setPatient] = useState(null);
  const [doctorId, setDoctorId] = useState(doctors[0]?.id || "");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function save(confirmDuplicate) {
    setBusy(true); setError(""); setMessage("");
    const result = await sendJson("/api/appointments/walk-in", "POST", { patientId: patient.id, doctorId, reason, confirmDuplicate });
    setBusy(false);
    if (!result.ok && result.code === "duplicate") {
      if (window.confirm(`${result.error}\n\nAdd them again anyway?`)) return save(true);
      return undefined;
    }
    if (!result.ok) return setError(result.error);
    setMessage(`${patient.name} is token #${result.data.appointment.tokenNumber}.`);
    setPatient(null); setReason("");
    router.refresh();
    return undefined;
  }

  if (doctors.length === 0) return <p className="muted">No doctor is assigned to this branch yet.</p>;

  return (
    <div className="form">
      <div className="field">
        <label>Patient</label>
        <PatientPicker value={patient} onChange={setPatient} canRegister={canRegisterPatient} />
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="wiDoctor">Doctor</label>
          <select id="wiDoctor" value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
            {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="wiReason">Reason (optional)</label>
          <input id="wiReason" value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} />
        </div>
      </div>
      <p className="form-error" role="alert" aria-live="polite">{error}</p>
      {message ? <p className="form-ok" role="status">{message}</p> : null}
      <div><button type="button" className="btn btn-primary" onClick={() => save(false)} disabled={busy || !patient || !doctorId}>{busy ? "Adding…" : "Add to queue"}</button></div>
    </div>
  );
}
