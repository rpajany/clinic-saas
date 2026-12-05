"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";
import PatientPicker from "./PatientPicker";
import SlotPicker from "./SlotPicker";

// Book a time slot: patient, doctor, date, time, reason.
export default function BookingForm({ doctors, initialPatient, initialDoctorId, initialDate, minDate, maxDate, canRegisterPatient }) {
  const router = useRouter();
  const [patient, setPatient] = useState(initialPatient || null);
  const [doctorId, setDoctorId] = useState(doctors.some((d) => d.id === initialDoctorId) ? initialDoctorId : doctors[0]?.id || "");
  const [date, setDate] = useState(initialDate && initialDate >= minDate && initialDate <= maxDate ? initialDate : minDate);
  const [startTime, setStartTime] = useState("");
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(confirmDuplicate) {
    setBusy(true); setError("");
    const result = await sendJson("/api/appointments", "POST", {
      patientId: patient.id, doctorId, date, startTime, reason, notes, confirmDuplicate,
    });
    setBusy(false);

    if (!result.ok && result.code === "duplicate") {
      if (window.confirm(`${result.error}\n\nBook another one anyway?`)) return save(true);
      return undefined;
    }
    if (!result.ok && result.code === "slot_taken") {
      setError(result.error);
      setStartTime("");
      setRefreshKey((k) => k + 1); // reload the times
      return undefined;
    }
    if (!result.ok) return setError(result.error);

    router.push(`/dashboard/appointments/${result.data.appointment.id}`);
    router.refresh();
    return undefined;
  }

  function handleSubmit(event) {
    event.preventDefault();
    save(false);
  }

  const ready = patient && doctorId && date && startTime;

  return (
    <form onSubmit={handleSubmit} className="form" noValidate>
      <div className="field">
        <label>Patient</label>
        <PatientPicker value={patient} onChange={setPatient} canRegister={canRegisterPatient} />
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="doctor">Doctor</label>
          <select id="doctor" value={doctorId} onChange={(e) => { setDoctorId(e.target.value); setStartTime(""); }}>
            {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}{d.specialty ? `, ${d.specialty}` : ""}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="date">Date</label>
          <input id="date" type="date" value={date} min={minDate} max={maxDate} onChange={(e) => { setDate(e.target.value); setStartTime(""); }} />
        </div>
      </div>

      <div className="field">
        <label>Time</label>
        <SlotPicker doctorId={doctorId} date={date} value={startTime} onChange={setStartTime} refreshKey={refreshKey} />
      </div>

      <div className="field">
        <label htmlFor="reason">Reason for visit (optional)</label>
        <input id="reason" value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="notes">Notes (optional)</label>
        <textarea id="notes" rows={2} maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>

      <p className="form-error" role="alert" aria-live="polite">{error}</p>
      <div className="button-row">
        <button type="submit" className="btn btn-primary" disabled={busy || !ready}>{busy ? "Booking…" : "Book appointment"}</button>
        <button type="button" className="btn btn-ghost" onClick={() => router.back()} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}
