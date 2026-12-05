"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";
import StatusBadge from "@/components/ui/StatusBadge";

const EMPTY = { name: "", code: "", phone: "", email: "", address: { line1: "", line2: "", city: "", state: "", postalCode: "", country: "" } };

// List of branches with add, edit, make-main and switch-on/off.
export default function BranchesManager({ branches, canCreate, canUpdate, usage }) {
  const router = useRouter();
  const [editingId, setEditingId] = useState(null); // null = adding a new branch
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const setAddress = (field) => (e) => setForm((f) => ({ ...f, address: { ...f.address, [field]: e.target.value } }));

  const atLimit = usage.used >= usage.max;
  const showForm = editingId ? canUpdate : canCreate;

  function startNew() { setEditingId(null); setForm(EMPTY); setError(""); setMessage(""); }
  function startEdit(b) {
    setEditingId(b.id);
    setForm({ name: b.name, code: b.code, phone: b.phone, email: b.email, address: b.address });
    setError(""); setMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    const result = editingId
      ? await sendJson(`/api/branches/${editingId}`, "PATCH", form)
      : await sendJson("/api/branches", "POST", form);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setMessage(editingId ? "Branch updated." : "Branch added.");
    if (!editingId) startNew();
    router.refresh();
  }

  async function runAction(id, body, confirmText) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true); setError(""); setMessage("");
    const result = await sendJson(`/api/branches/${id}`, "PATCH", body);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    router.refresh();
  }

  return (
    <div className="split">
      <section className="panel">
        <div className="panel-head">
          <h2>Branches</h2>
          {canCreate ? <button type="button" className="btn btn-ghost btn-small" onClick={startNew}>Add branch</button> : null}
        </div>
        <p className={`small ${atLimit ? "text-warn" : "muted"}`}>
          {usage.used} of {usage.max} branches in use on your plan.{atLimit ? " Upgrade your plan to add more." : ""}
        </p>
        <ul className="plan-list">
          {branches.map((b) => (
            <li key={b.id} className={`branch-item ${editingId === b.id ? "plan-row-active" : ""}`}>
              <div>
                <strong>{b.name}</strong> <small className="muted">{b.code}</small>
                <div className="branch-badges">
                  {b.isMain ? <StatusBadge tone="done">Main</StatusBadge> : null}
                  {!b.isActive ? <StatusBadge tone="danger">Off</StatusBadge> : null}
                </div>
                <small className="muted block">{[b.address.city, b.phone].filter(Boolean).join(", ")}</small>
              </div>
              {canUpdate ? (
                <div className="row-actions">
                  <button type="button" className="btn-link" onClick={() => startEdit(b)} disabled={busy}>Edit</button>
                  {!b.isMain ? <button type="button" className="btn-link" onClick={() => runAction(b.id, { action: "setMain" }, `Make ${b.name} the main branch?`)} disabled={busy}>Make main</button> : null}
                  {!b.isMain ? (
                    b.isActive
                      ? <button type="button" className="btn-link btn-link-danger" onClick={() => runAction(b.id, { action: "setActive", isActive: false }, `Switch off ${b.name}? Staff will no longer be able to work in it.`)} disabled={busy}>Switch off</button>
                      : <button type="button" className="btn-link" onClick={() => runAction(b.id, { action: "setActive", isActive: true })} disabled={busy}>Switch on</button>
                  ) : null}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
        <p className="form-error" role="alert" aria-live="polite">{error}</p>
      </section>

      {showForm ? (
        <section className="panel">
          <h2>{editingId ? "Edit branch" : "Add branch"}</h2>
          <form onSubmit={handleSubmit} className="form" noValidate>
            <div className="field-row">
              <div className="field">
                <label htmlFor="bname">Branch name</label>
                <input id="bname" value={form.name} onChange={set("name")} required />
              </div>
              <div className="field">
                <label htmlFor="bcode">Code (optional)</label>
                <input id="bcode" value={form.code} onChange={set("code")} maxLength={12} placeholder="auto" />
              </div>
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="bphone">Phone</label>
                <input id="bphone" type="tel" value={form.phone} onChange={set("phone")} />
              </div>
              <div className="field">
                <label htmlFor="bemail">Email</label>
                <input id="bemail" type="email" value={form.email} onChange={set("email")} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="bline1">Address line 1</label>
              <input id="bline1" value={form.address.line1} onChange={setAddress("line1")} />
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="bcity">City</label>
                <input id="bcity" value={form.address.city} onChange={setAddress("city")} />
              </div>
              <div className="field">
                <label htmlFor="bstate">State / emirate</label>
                <input id="bstate" value={form.address.state} onChange={setAddress("state")} />
              </div>
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="bpostal">Postal code</label>
                <input id="bpostal" value={form.address.postalCode} onChange={setAddress("postalCode")} />
              </div>
              <div className="field">
                <label htmlFor="bcountry">Country</label>
                <input id="bcountry" value={form.address.country} onChange={setAddress("country")} />
              </div>
            </div>
            {message ? <p className="form-ok" role="status">{message}</p> : null}
            <div>
              <button type="submit" className="btn btn-primary" disabled={busy || (!editingId && atLimit)}>
                {busy ? "Saving…" : editingId ? "Save changes" : "Add branch"}
              </button>
            </div>
          </form>
        </section>
      ) : null}
    </div>
  );
}
