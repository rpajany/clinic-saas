"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";
import { findAllergyConflicts } from "@/lib/prescriptions/allergy";
import { DURATION_UNITS, FREQUENCIES, MAX_ITEMS, MEDICINE_FORMS, TIMINGS } from "@/config/prescription-options";

const blankRow = () => ({ name: "", strength: "", form: "", dose: "", frequency: "od", frequencyText: "", durationValue: "", durationUnit: "", timing: "", instructions: "" });
const fromItem = (i) => ({ ...blankRow(), ...i, durationValue: i.durationValue ?? "", durationUnit: i.durationUnit || "", frequency: i.frequency || "od" });

// Write the medicines of a prescription. Possible allergy clashes are shown while typing.
export default function PrescriptionForm({ consultationId, prescription, patient, diagnoses, suggestions }) {
  const router = useRouter();
  const [rows, setRows] = useState(prescription?.items?.length ? prescription.items.map(fromItem) : [blankRow()]);
  const [notes, setNotes] = useState(prescription?.notes || "");
  const [currentId, setCurrentId] = useState(prescription?.id || null); // set once the draft exists
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const conflicts = useMemo(
    () => findAllergyConflicts(rows.map((r) => ({ name: r.name, strength: r.strength })), patient.allergies),
    [rows, patient.allergies]
  );

  const setRow = (i, patch) => setRows((all) => all.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const move = (i, d) => setRows((all) => {
    const j = i + d;
    if (j < 0 || j >= all.length) return all;
    const copy = [...all];
    [copy[i], copy[j]] = [copy[j], copy[i]];
    return copy;
  });

  async function submit(issue) {
    setBusy(true); setError("");
    const payload = { items: rows, notes };

    // 1. Make sure the draft exists and holds what is on screen.
    let id = currentId;
    if (!id) {
      const created = await sendJson("/api/prescriptions", "POST", { consultationId, ...payload });
      if (!created.ok) { setBusy(false); return setError(created.error); }
      id = created.data.prescription.id;
      setCurrentId(id);
    } else if (!issue) {
      const saved = await sendJson(`/api/prescriptions/${id}`, "PATCH", payload);
      if (!saved.ok) { setBusy(false); return setError(saved.error); }
    }

    // 2. Issue it. The server repeats the allergy check; the doctor confirms if something was found.
    if (issue) {
      let result = await sendJson(`/api/prescriptions/${id}`, "PATCH", { ...payload, issue: true });
      if (!result.ok && result.code === "allergy") {
        const list = (result.extra?.conflicts || []).map((c) => `- ${c.medicine}: patient allergy "${c.allergy}" (${c.reason})`).join("\n");
        if (window.confirm(`Possible allergy clash:\n${list}\n\nIssue this prescription anyway?`)) {
          result = await sendJson(`/api/prescriptions/${id}`, "PATCH", { ...payload, issue: true, acknowledgeAllergies: true });
        } else {
          setBusy(false);
          return setError("Not issued. Change the medicine, or issue it after confirming the allergy warning.");
        }
      }
      if (!result.ok) { setBusy(false); return setError(result.error); }
    }

    setBusy(false);
    router.push(`/dashboard/prescriptions/${id}`);
    router.refresh();
  }

  return (
    <div className="form">
      <section className="panel">
        <div className="rx-patient">
          <div><strong>{patient.name}</strong> <code>{patient.patientNumber}</code></div>
          {diagnoses.length > 0 ? <small className="muted">Diagnosis: {diagnoses.join("; ")}</small> : null}
        </div>
        {patient.allergies.length > 0 ? (
          <div className="allergy-alert" role="note"><strong>Allergies</strong><span>{patient.allergies.join(", ")}</span></div>
        ) : (
          <p className="muted small">No allergies recorded for this patient.</p>
        )}
      </section>

      <datalist id="rx-medicines">{suggestions.map((m) => <option key={m} value={m} />)}</datalist>

      {rows.map((row, i) => {
        const here = conflicts.filter((c) => c.index === i);
        return (
          <section key={i} className="panel rx-row">
            <div className="panel-head">
              <h2>Medicine {i + 1}</h2>
              <span className="tf-actions">
                <button type="button" className="btn-link" onClick={() => move(i, -1)} disabled={i === 0}>Up</button>
                <button type="button" className="btn-link" onClick={() => move(i, 1)} disabled={i === rows.length - 1}>Down</button>
                <button type="button" className="btn-link btn-link-danger" onClick={() => setRows((all) => (all.length > 1 ? all.filter((_, j) => j !== i) : [blankRow()]))}>Remove</button>
              </span>
            </div>
            {here.length > 0 ? (
              <div className="allergy-alert" role="alert">
                <strong>Possible allergy</strong>
                {here.map((c) => <span key={c.allergy}>{c.medicine}: patient is allergic to {c.allergy} ({c.reason})</span>)}
              </div>
            ) : null}
            <div className="rx-grid">
              <div className="field rx-wide"><label htmlFor={`m${i}`}>Medicine</label><input id={`m${i}`} list="rx-medicines" value={row.name} maxLength={120} onChange={(e) => setRow(i, { name: e.target.value })} autoComplete="off" /></div>
              <div className="field"><label htmlFor={`s${i}`}>Strength</label><input id={`s${i}`} value={row.strength} maxLength={40} placeholder="e.g. 500 mg" onChange={(e) => setRow(i, { strength: e.target.value })} /></div>
              <div className="field"><label htmlFor={`f${i}`}>Form</label>
                <select id={`f${i}`} value={row.form} onChange={(e) => setRow(i, { form: e.target.value })}>
                  <option value="">Not stated</option>
                  {MEDICINE_FORMS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                </select>
              </div>
              <div className="field"><label htmlFor={`d${i}`}>Dose each time</label><input id={`d${i}`} value={row.dose} maxLength={40} placeholder="e.g. 1 tablet, 5 ml" onChange={(e) => setRow(i, { dose: e.target.value })} /></div>
              <div className="field"><label htmlFor={`q${i}`}>How often</label>
                <select id={`q${i}`} value={row.frequency} onChange={(e) => setRow(i, { frequency: e.target.value })}>
                  {FREQUENCIES.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                </select>
              </div>
              {row.frequency === "custom" ? (
                <div className="field"><label htmlFor={`qt${i}`}>Write how often</label><input id={`qt${i}`} value={row.frequencyText} maxLength={40} placeholder="e.g. 1-0-1" onChange={(e) => setRow(i, { frequencyText: e.target.value })} /></div>
              ) : null}
              <div className="field"><label htmlFor={`n${i}`}>For how long</label>
                <div className="rx-duration">
                  <input id={`n${i}`} type="number" min="1" value={row.durationUnit === "ongoing" ? "" : row.durationValue} disabled={row.durationUnit === "ongoing"} aria-label="Number" onChange={(e) => setRow(i, { durationValue: e.target.value, durationUnit: row.durationUnit || "days" })} />
                  <select aria-label="Unit" value={row.durationUnit} onChange={(e) => setRow(i, { durationUnit: e.target.value })}>
                    <option value="">Not stated</option>
                    {DURATION_UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
                  </select>
                </div>
              </div>
              <div className="field"><label htmlFor={`t${i}`}>With food?</label>
                <select id={`t${i}`} value={row.timing} onChange={(e) => setRow(i, { timing: e.target.value })}>
                  <option value="">Any time</option>
                  {TIMINGS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div className="field rx-wide"><label htmlFor={`i${i}`}>Instructions (optional)</label><input id={`i${i}`} value={row.instructions} maxLength={200} onChange={(e) => setRow(i, { instructions: e.target.value })} /></div>
            </div>
          </section>
        );
      })}

      {rows.length < MAX_ITEMS ? <div><button type="button" className="btn btn-ghost" onClick={() => setRows((all) => [...all, blankRow()])}>Add another medicine</button></div> : null}

      <section className="panel">
        <div className="field"><label htmlFor="rxnotes">Advice for the patient (optional)</label><textarea id="rxnotes" rows={3} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
        <p className="muted small">The allergy check is only a reminder. It knows the patient&apos;s recorded allergies and a short list of drug groups, so please check yourself too.</p>
      </section>

      <p className="form-error" role="alert" aria-live="polite">{error}</p>
      <div className="button-row">
        <button type="button" className="btn btn-ghost" onClick={() => submit(false)} disabled={busy}>{busy ? "Working…" : "Save draft"}</button>
        <button type="button" className="btn btn-primary" onClick={() => submit(true)} disabled={busy}>Issue prescription</button>
      </div>
    </div>
  );
}
