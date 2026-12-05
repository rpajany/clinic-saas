"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";
import SlotPicker from "./SlotPicker";

// Move a booked appointment to another free time (and optionally another doctor).
export default function RescheduleForm({ appointment, doctors, minDate, maxDate }) {
  const router = useRouter();
  const [doctorId, setDoctorId] = useState(appointment.doctorId);
  const [date, setDate] = useState(appointment.date >= minDate ? appointment.date : minDate);
  const [startTime, setStartTime] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    const result = await sendJson(`/api/appointments/${appointment.id}`, "PATCH", { action: "reschedule", doctorId, date, startTime });
    setBusy(false);
    if (!result.ok && result.code === "slot_taken") {
      setError(result.error); setStartTime(""); setRefreshKey((k) => k + 1);
      return;
    }
    if (!result.ok) return setError(result.error);
    setMessage("Appointment moved.");
    setStartTime("");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="form" noValidate>
      <div className="field-row">
        <div className="field">
          <label htmlFor="rsDoctor">Doctor</label>
          <select id="rsDoctor" value={doctorId} onChange={(e) => { setDoctorId(e.target.value); setStartTime(""); }}>
            {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="rsDate">New date</label>
          <input id="rsDate" type="date" value={date} min={minDate} max={maxDate} onChange={(e) => { setDate(e.target.value); setStartTime(""); }} />
        </div>
      </div>
      <div className="field">
        <label>New time</label>
        <SlotPicker doctorId={doctorId} date={date} branchId={appointment.branchId} excludeId={appointment.id} value={startTime} onChange={setStartTime} refreshKey={refreshKey} />
      </div>
      <p className="form-error" role="alert" aria-live="polite">{error}</p>
      {message ? <p className="form-ok" role="status">{message}</p> : null}
      <div><button type="submit" className="btn btn-primary" disabled={busy || !startTime}>{busy ? "Saving…" : "Move appointment"}</button></div>
    </form>
  );
}
