"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";
import StatusBadge from "@/components/ui/StatusBadge";
import { MAX_TEMPLATE_FIELDS, TEMPLATE_FIELD_TYPES } from "@/config/consultation-options";

const EMPTY = { name: "", specialty: "", description: "", isActive: true, fields: [] };
const newField = () => ({ label: "", type: "text", unit: "", optionsText: "" });

// List of specialty templates and an editor for the fields of each one.
export default function TemplatesManager({ templates, canEdit }) {
  const router = useRouter();
  const [editingId, setEditingId] = useState(null); // null = a new template
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const setRow = (i, key, value) => setForm((f) => ({ ...f, fields: f.fields.map((r, j) => (j === i ? { ...r, [key]: value } : r)) }));
  const moveRow = (i, d) => setForm((f) => {
    const rows = [...f.fields];
    const j = i + d;
    if (j < 0 || j >= rows.length) return f;
    [rows[i], rows[j]] = [rows[j], rows[i]];
    return { ...f, fields: rows };
  });

  function startNew() { setEditingId(null); setForm(EMPTY); setError(""); setMessage(""); }
  function startEdit(t) {
    setEditingId(t.id);
    setForm({
      name: t.name, specialty: t.specialty, description: t.description, isActive: t.isActive,
      fields: t.fields.map((f) => ({ label: f.label, type: f.type, unit: f.unit, optionsText: f.options.join(", ") })),
    });
    setError(""); setMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    const result = editingId ? await sendJson(`/api/templates/${editingId}`, "PATCH", form) : await sendJson("/api/templates", "POST", form);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setMessage(editingId ? "Template saved." : "Template added.");
    if (!editingId) startNew();
    router.refresh();
  }

  return (
    <div className="split">
      <section className="panel">
        <div className="panel-head">
          <h2>Templates</h2>
          {canEdit ? <button type="button" className="btn btn-ghost btn-small" onClick={startNew}>New template</button> : null}
        </div>
        <ul className="plan-list">
          {templates.map((t) => (
            <li key={t.id}>
              <button type="button" className={`plan-row ${t.id === editingId ? "plan-row-active" : ""}`} onClick={() => startEdit(t)}>
                <span><strong>{t.name}</strong><small className="muted">{t.specialty || "No specialty"}, {t.fields.length} field{t.fields.length === 1 ? "" : "s"}</small></span>
                {!t.isActive ? <StatusBadge tone="danger">Off</StatusBadge> : null}
              </button>
            </li>
          ))}
        </ul>
        <p className="muted small">Doctors choose a template on the consultation screen. Changing a template never changes consultations already written.</p>
      </section>

      <section className="panel">
        <h2>{editingId ? "Edit template" : "New template"}</h2>
        <form onSubmit={handleSubmit} className="form" noValidate>
          <fieldset className="fieldset" disabled={!canEdit || busy}>
            <div className="field-row">
              <div className="field"><label htmlFor="tname">Name</label><input id="tname" value={form.name} onChange={set("name")} maxLength={60} /></div>
              <div className="field"><label htmlFor="tspec">Specialty</label><input id="tspec" value={form.specialty} onChange={set("specialty")} maxLength={60} /></div>
            </div>
            <div className="field"><label htmlFor="tdesc">Description</label><input id="tdesc" value={form.description} onChange={set("description")} maxLength={200} /></div>
            <label className="check"><input type="checkbox" checked={form.isActive} onChange={set("isActive")} /> Available to doctors</label>

            <h3>Fields</h3>
            {form.fields.length === 0 ? <p className="muted small">No extra fields. Doctors still get vitals, complaint, examination, diagnosis and plan.</p> : null}
            {form.fields.map((row, i) => (
              <div key={i} className="tf-row">
                <input aria-label="Field label" placeholder="Label, e.g. Last menstrual period" maxLength={60} value={row.label} onChange={(e) => setRow(i, "label", e.target.value)} />
                <select aria-label="Field type" value={row.type} onChange={(e) => setRow(i, "type", e.target.value)}>
                  {TEMPLATE_FIELD_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
                {row.type === "number" ? <input aria-label="Unit" placeholder="Unit (optional)" maxLength={10} value={row.unit} onChange={(e) => setRow(i, "unit", e.target.value)} /> : null}
                {row.type === "select" ? <input aria-label="Choices" placeholder="Choices, separated by commas" value={row.optionsText} onChange={(e) => setRow(i, "optionsText", e.target.value)} /> : null}
                {canEdit ? (
                  <span className="tf-actions">
                    <button type="button" className="btn-link" onClick={() => moveRow(i, -1)} disabled={i === 0}>Up</button>
                    <button type="button" className="btn-link" onClick={() => moveRow(i, 1)} disabled={i === form.fields.length - 1}>Down</button>
                    <button type="button" className="btn-link btn-link-danger" onClick={() => setForm((f) => ({ ...f, fields: f.fields.filter((_, j) => j !== i) }))}>Remove</button>
                  </span>
                ) : null}
              </div>
            ))}
            {canEdit && form.fields.length < MAX_TEMPLATE_FIELDS ? (
              <div><button type="button" className="btn btn-ghost btn-small" onClick={() => setForm((f) => ({ ...f, fields: [...f.fields, newField()] }))}>Add field</button></div>
            ) : null}
          </fieldset>

          <p className="form-error" role="alert" aria-live="polite">{error}</p>
          {message ? <p className="form-ok" role="status">{message}</p> : null}
          {canEdit ? <div><button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : editingId ? "Save template" : "Add template"}</button></div> : <p className="muted small">Only the clinic admin can change templates.</p>}
        </form>
      </section>
    </div>
  );
}
