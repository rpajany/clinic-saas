"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";

// Medical background: allergies, long-term conditions, medicines, surgeries and family history.
// (Notes from each visit are kept in the consultation record, built in V8.)
export default function MedicalHistoryForm({ patientId, history, canEdit }) {
  const router = useRouter();
  const [form, setForm] = useState({
    allergies: history.allergies.join("\n"),
    chronicConditions: history.chronicConditions.join("\n"),
    currentMedications: history.currentMedications,
    pastSurgeries: history.pastSurgeries,
    familyHistory: history.familyHistory,
    notes: history.notes,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    const result = await sendJson(`/api/patients/${patientId}/history`, "PATCH", form);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setMessage("Medical history saved.");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="form" noValidate>
      <fieldset className="fieldset" disabled={!canEdit || busy}>
        <div className="field-row">
          <div className="field">
            <label htmlFor="allergies">Allergies (one per line)</label>
            <textarea id="allergies" rows={3} value={form.allergies} onChange={set("allergies")} />
          </div>
          <div className="field">
            <label htmlFor="chronicConditions">Long-term conditions (one per line)</label>
            <textarea id="chronicConditions" rows={3} value={form.chronicConditions} onChange={set("chronicConditions")} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="currentMedications">Current medicines</label>
          <textarea id="currentMedications" rows={2} maxLength={1000} value={form.currentMedications} onChange={set("currentMedications")} />
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="pastSurgeries">Past surgeries</label>
            <textarea id="pastSurgeries" rows={2} maxLength={1000} value={form.pastSurgeries} onChange={set("pastSurgeries")} />
          </div>
          <div className="field">
            <label htmlFor="familyHistory">Family history</label>
            <textarea id="familyHistory" rows={2} maxLength={1000} value={form.familyHistory} onChange={set("familyHistory")} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="historyNotes">Other notes</label>
          <textarea id="historyNotes" rows={2} maxLength={1000} value={form.notes} onChange={set("notes")} />
        </div>
      </fieldset>
      <p className="form-error" role="alert" aria-live="polite">{error}</p>
      {message ? <p className="form-ok" role="status">{message}</p> : null}
      {canEdit ? <div><button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save medical history"}</button></div> : null}
    </form>
  );
}
