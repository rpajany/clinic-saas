"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";
import { DIAGNOSIS_KINDS, MAX_DIAGNOSES } from "@/config/consultation-options";
import { VITAL_FIELDS, calcBmi } from "@/lib/consultations/vitals";
import { formatDate } from "@/lib/format";
import PatientSummary from "./PatientSummary";
import PrescriptionList from "@/components/prescriptions/PrescriptionList";
import TemplateFields from "./TemplateFields";

const show = (v) => (v === null || v === undefined ? "" : String(v));

// The doctor's screen for one visit. Saves a draft (also by itself every 45 seconds) and finalizes.
export default function ConsultationForm({ consultation: c, patient, appointment, templates, previous, prescriptions = [], canPrescribe = false }) {
  const router = useRouter();

  const [vitals, setVitals] = useState(() => ({
    ...Object.fromEntries(VITAL_FIELDS.map((f) => [f.key, show(c.vitals[f.key])])),
    notes: c.vitals.notes || "",
  }));
  const [text, setText] = useState({
    complaint: c.complaint, historyOfIllness: c.historyOfIllness, examination: c.examination,
    plan: c.plan, advice: c.advice, followUpDate: c.followUpDate, followUpNote: c.followUpNote,
  });
  const [diagnoses, setDiagnoses] = useState(c.diagnoses.length ? c.diagnoses : [{ name: "", code: "", kind: "primary" }]);
  const [templateId, setTemplateId] = useState(c.template.id);
  const [fields, setFields] = useState(c.template.fields);
  const [values, setValues] = useState(c.templateValues);

  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [savedAt, setSavedAt] = useState("");

  // Refs always hold the latest data, so the timer below never saves old text.
  const latest = useRef({});
  const dirtyRef = useRef(false);
  const busyRef = useRef(false);
  latest.current = { vitals, ...text, diagnoses, templateId, templateValues: values };
  dirtyRef.current = dirty;

  const touch = () => { setDirty(true); setSavedAt(""); };

  async function save(finalize = false, silent = false) {
    if (busyRef.current) return false;
    busyRef.current = true;
    if (!silent) { setBusy(true); setError(""); }
    const result = await sendJson(`/api/consultations/${c.id}`, "PATCH", { ...latest.current, finalize });
    busyRef.current = false;
    setBusy(false);
    if (!result.ok) { setError(silent ? `Autosave failed: ${result.error}` : result.error); return false; }
    setError("");
    setDirty(false);
    setSavedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    if (finalize) router.refresh(); // the page now shows the locked record
    return true;
  }

  // Autosave every 45 seconds when something changed, and warn before closing the tab with unsaved text.
  useEffect(() => {
    const timer = setInterval(() => { if (dirtyRef.current) save(false, true); }, 45000);
    const warn = (event) => { if (dirtyRef.current) { event.preventDefault(); event.returnValue = ""; } };
    window.addEventListener("beforeunload", warn);
    return () => { clearInterval(timer); window.removeEventListener("beforeunload", warn); };
    // save only uses refs and stable setters, so it is safe to start the timer once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Saves what is on screen first, so nothing is lost when moving to the prescription page.
  async function prescribe() {
    if (dirtyRef.current && !(await save(false))) return;
    router.push(`/dashboard/prescriptions/new?consultationId=${c.id}`);
  }

  async function finalize() {
    if (!window.confirm("Finalize this consultation?\n\nIt will be locked. You will only be able to add dated notes afterwards.")) return;
    await save(true);
  }

  function changeTemplate(event) {
    const t = templates.find((x) => x.id === event.target.value);
    if (!t) return;
    touch();
    setTemplateId(t.id);
    setFields(t.fields);
    // Keep answers whose field also exists in the new template.
    setValues((old) => Object.fromEntries(t.fields.filter((f) => old[f.key] !== undefined).map((f) => [f.key, old[f.key]])));
  }

  const setVital = (key) => (e) => { touch(); setVitals((v) => ({ ...v, [key]: e.target.value })); };
  const setField = (key) => (e) => { touch(); setText((t) => ({ ...t, [key]: e.target.value })); };
  const setDx = (index, field, value) => { touch(); setDiagnoses((list) => list.map((d, i) => (i === index ? { ...d, [field]: value } : d))); };
  const bmi = calcBmi(Number(vitals.weightKg), Number(vitals.heightCm));

  // The current template may have been switched off since: keep it in the list so it still shows.
  const options = templates.some((t) => t.id === templateId) || !c.template.name ? templates : [{ id: templateId, name: `${c.template.name} (switched off)` }, ...templates];

  return (
    <div className="consult-layout">
      <div className="consult-main">
        <section className="panel">
          <h2>Vital signs</h2>
          <div className="vitals-grid">
            {VITAL_FIELDS.map((f) => (
              <div key={f.key} className="field">
                <label htmlFor={`v_${f.key}`}>{f.label} <small className="muted">{f.unit}</small></label>
                <input id={`v_${f.key}`} type="number" inputMode="decimal" step={f.step || "1"} min={f.min} max={f.max} value={vitals[f.key]} onChange={setVital(f.key)} />
              </div>
            ))}
            <div className="field">
              <label>BMI</label>
              <output className="bmi">{bmi ?? "-"}</output>
            </div>
          </div>
          <div className="field">
            <label htmlFor="vnotes">Notes on the readings</label>
            <input id="vnotes" maxLength={300} value={vitals.notes} onChange={setVital("notes")} />
          </div>
        </section>

        <section className="panel">
          <h2>Complaint and examination</h2>
          <div className="form">
            <div className="field"><label htmlFor="complaint">Presenting complaint</label><textarea id="complaint" rows={2} maxLength={1000} value={text.complaint} onChange={setField("complaint")} /></div>
            <div className="field"><label htmlFor="hpi">History of the illness</label><textarea id="hpi" rows={3} maxLength={2000} value={text.historyOfIllness} onChange={setField("historyOfIllness")} /></div>
            <div className="field"><label htmlFor="exam">Examination findings</label><textarea id="exam" rows={3} maxLength={2000} value={text.examination} onChange={setField("examination")} /></div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Specialty form</h2>
            <select aria-label="Template" value={templateId} onChange={changeTemplate} className="template-select">
              {options.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <TemplateFields fields={fields} values={values} onChange={(key, value) => { touch(); setValues((v) => ({ ...v, [key]: value })); }} />
        </section>

        <section className="panel">
          <h2>Diagnosis</h2>
          <div className="dx-list">
            {diagnoses.map((d, i) => (
              <div key={i} className="dx-row">
                <input aria-label="Diagnosis" placeholder="Diagnosis" maxLength={120} value={d.name} onChange={(e) => setDx(i, "name", e.target.value)} />
                <input aria-label="Code (optional)" placeholder="Code, e.g. J06.9" maxLength={12} value={d.code} onChange={(e) => setDx(i, "code", e.target.value)} className="dx-code" />
                <select aria-label="Type" value={d.kind} onChange={(e) => setDx(i, "kind", e.target.value)}>
                  {DIAGNOSIS_KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
                </select>
                <button type="button" className="btn-link btn-link-danger" onClick={() => { touch(); setDiagnoses((list) => list.filter((_, j) => j !== i)); }}>Remove</button>
              </div>
            ))}
          </div>
          {diagnoses.length < MAX_DIAGNOSES ? (
            <button type="button" className="btn btn-ghost btn-small" onClick={() => { touch(); setDiagnoses((list) => [...list, { name: "", code: "", kind: list.length ? "secondary" : "primary" }]); }}>Add diagnosis</button>
          ) : null}
        </section>

        <section className="panel">
          <h2>Plan and advice</h2>
          <div className="form">
            <div className="field"><label htmlFor="plan">Treatment plan</label><textarea id="plan" rows={3} maxLength={2000} value={text.plan} onChange={setField("plan")} /></div>
            <div className="field"><label htmlFor="advice">Advice to the patient</label><textarea id="advice" rows={2} maxLength={1000} value={text.advice} onChange={setField("advice")} /></div>
            <div className="field-row">
              <div className="field"><label htmlFor="fu">Follow-up date</label><input id="fu" type="date" value={text.followUpDate} onChange={setField("followUpDate")} /></div>
              <div className="field"><label htmlFor="fun">Follow-up note</label><input id="fun" maxLength={300} value={text.followUpNote} onChange={setField("followUpNote")} /></div>
            </div>
          </div>
        </section>

        <div className="consult-bar">
          <div className="consult-bar-status" role="status" aria-live="polite">
            {error ? <span className="form-error">{error}</span> : dirty ? <span className="muted">Unsaved changes</span> : savedAt ? <span className="form-ok">Saved at {savedAt}</span> : <span className="muted">Draft</span>}
          </div>
          <button type="button" className="btn btn-ghost" onClick={() => save(false)} disabled={busy}>{busy ? "Saving…" : "Save draft"}</button>
          {canPrescribe ? <button type="button" className="btn btn-ghost" onClick={prescribe} disabled={busy}>Prescribe</button> : null}
          <button type="button" className="btn btn-primary" onClick={finalize} disabled={busy}>Finalize</button>
        </div>
      </div>

      <aside className="consult-side">
        <section className="panel"><h2>Patient</h2><PatientSummary patient={patient} appointment={appointment} /></section>
        <section className="panel">
          <h2>Prescriptions</h2>
          <PrescriptionList items={prescriptions} canCreate={canPrescribe} consultationId={c.id} />
        </section>
        <section className="panel">
          <h2>Previous visits</h2>
          {previous.length === 0 ? <p className="muted small">No earlier visits recorded.</p> : (
            <ul className="prev-list">
              {previous.map((p) => (
                <li key={p.id}>
                  <Link href={`/dashboard/consultations/${p.id}`} target="_blank" rel="noopener noreferrer" className="table-link">{formatDate(p.date)}</Link>
                  <small className="muted block">{p.doctorName}</small>
                  <small className="block">{p.diagnoses.join(", ") || p.complaint || "No details"}</small>
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>
    </div>
  );
}
