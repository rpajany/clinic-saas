"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";

// A doctor's professional details, fee and appointment length.
export default function DoctorProfileForm({ doctorId, profile, currency, clinicSlotMinutes, canEdit }) {
  const router = useRouter();
  const [form, setForm] = useState(profile);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    const result = await sendJson(`/api/doctors/${doctorId}`, "PATCH", form);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setMessage("Profile saved.");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="form" noValidate>
      <fieldset className="fieldset" disabled={!canEdit || busy}>
        <div className="field-row">
          <div className="field">
            <label htmlFor="specialty">Specialty</label>
            <input id="specialty" value={form.specialty} onChange={set("specialty")} placeholder="e.g. Paediatrics" />
          </div>
          <div className="field">
            <label htmlFor="qualifications">Qualifications</label>
            <input id="qualifications" value={form.qualifications} onChange={set("qualifications")} placeholder="e.g. MBBS, MD" />
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="registrationNumber">Medical registration number</label>
            <input id="registrationNumber" value={form.registrationNumber} onChange={set("registrationNumber")} />
          </div>
          <div className="field">
            <label htmlFor="experienceYears">Experience (years)</label>
            <input id="experienceYears" type="number" min="0" max="80" value={form.experienceYears} onChange={set("experienceYears")} />
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="consultationFee">Consultation fee ({currency})</label>
            <input id="consultationFee" type="number" min="0" step="0.01" value={form.consultationFee} onChange={set("consultationFee")} />
          </div>
          <div className="field">
            <label htmlFor="slotMinutes">Appointment length (minutes)</label>
            <input id="slotMinutes" type="number" min="5" max="120" value={form.slotMinutes} onChange={set("slotMinutes")} placeholder={`Clinic default: ${clinicSlotMinutes}`} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="bio">About</label>
          <textarea id="bio" rows={3} maxLength={500} value={form.bio} onChange={set("bio")} />
        </div>
        <label className="check">
          <input type="checkbox" checked={form.isAcceptingAppointments} onChange={set("isAcceptingAppointments")} />
          Accepting appointments
        </label>
      </fieldset>
      <p className="form-error" role="alert" aria-live="polite">{error}</p>
      {message ? <p className="form-ok" role="status">{message}</p> : null}
      {canEdit ? <div><button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button></div> : null}
    </form>
  );
}
