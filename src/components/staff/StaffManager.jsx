"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";
import StatusBadge from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/format";

const EMPTY = { name: "", email: "", role: "", branchIds: [], password: "" };

// Staff list with add, edit, reset password and switch on/off.
export default function StaffManager({ staff, branches, roles, canCreate, canUpdate, usage }) {
  const router = useRouter();
  const roleLabel = Object.fromEntries(roles.map((r) => [r.value, r.label]));
  const [editingId, setEditingId] = useState(null); // null = adding a new person
  const [form, setForm] = useState({ ...EMPTY, role: roles[0]?.value || "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [credential, setCredential] = useState(null); // { name, password }
  const [copied, setCopied] = useState(false);

  const atLimit = usage.used >= usage.max;
  const isAdminRole = form.role === "clinic_admin";
  const showForm = editingId ? canUpdate : canCreate;
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  function toggleBranch(id) {
    setForm((f) => ({ ...f, branchIds: f.branchIds.includes(id) ? f.branchIds.filter((b) => b !== id) : [...f.branchIds, id] }));
  }
  function startNew() {
    setEditingId(null); setForm({ ...EMPTY, role: roles[0]?.value || "", branchIds: branches.length === 1 ? [branches[0].id] : [] });
    setError(""); setMessage("");
  }
  function startEdit(s) {
    setEditingId(s.id);
    setForm({ name: s.name, email: s.email, role: s.role, branchIds: s.branchIds.filter((b) => branches.some((x) => x.id === b)), password: "" });
    setError(""); setMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage(""); setCredential(null);
    const result = editingId
      ? await sendJson(`/api/staff/${editingId}`, "PATCH", form)
      : await sendJson("/api/staff", "POST", form);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    if (editingId) {
      setMessage("Changes saved.");
    } else {
      setCredential({ name: result.data.staff.name, email: result.data.staff.email, password: result.data.temporaryPassword });
      startNew();
    }
    router.refresh();
  }

  async function resetPassword(s) {
    if (!window.confirm(`Reset the password for ${s.name}? They will be signed out and must choose a new password.`)) return;
    setBusy(true); setError(""); setMessage(""); setCredential(null);
    const result = await sendJson(`/api/staff/${s.id}/password`, "POST");
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setCredential({ name: s.name, email: s.email, password: result.data.temporaryPassword });
    router.refresh();
  }

  async function setActive(s, isActive) {
    if (!isActive && !window.confirm(`Switch off ${s.name}? They will not be able to sign in.`)) return;
    setBusy(true); setError(""); setMessage("");
    const result = await sendJson(`/api/staff/${s.id}`, "PATCH", { action: "setActive", isActive });
    setBusy(false);
    if (!result.ok) return setError(result.error);
    router.refresh();
  }

  async function copyPassword() {
    try {
      await navigator.clipboard.writeText(credential.password);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setError("Could not copy. Select the password and copy it by hand.");
    }
  }

  return (
    <div className="split">
      <section className="panel">
        <div className="panel-head">
          <h2>Staff</h2>
          {canCreate ? <button type="button" className="btn btn-ghost btn-small" onClick={startNew}>Add staff</button> : null}
        </div>
        <p className={`small ${atLimit ? "text-warn" : "muted"}`}>
          {usage.used} of {usage.max} users in use on your plan.{atLimit ? " Upgrade your plan to add more." : ""}
        </p>

        {credential ? (
          <div className="credential-box" role="status">
            <strong>Temporary password for {credential.name}</strong>
            <code className="key credential-code">{credential.password}</code>
            <p className="small">Give it to them with their email ({credential.email}). It is shown only once, and they must choose a new password when they sign in.</p>
            <button type="button" className="btn btn-ghost btn-small" onClick={copyPassword}>{copied ? "Copied" : "Copy password"}</button>
          </div>
        ) : null}

        <ul className="plan-list">
          {staff.map((s) => (
            <li key={s.id} className={`branch-item ${editingId === s.id ? "plan-row-active" : ""}`}>
              <div>
                <strong>{s.name}</strong> <small className="muted">{roleLabel[s.role] || s.role.replace("_", " ")}</small>
                <div className="branch-badges">
                  {s.isSelf ? <StatusBadge tone="info">You</StatusBadge> : null}
                  {!s.isActive ? <StatusBadge tone="danger">Off</StatusBadge> : null}
                  {s.mustChangePassword ? <StatusBadge tone="planned">Password not set</StatusBadge> : null}
                </div>
                <small className="muted block">{s.email}</small>
                <small className="muted block">{s.role === "clinic_admin" ? "All branches" : s.branchNames.join(", ") || "No branch"}{s.lastLoginAt ? `, last sign in ${formatDate(s.lastLoginAt)}` : ""}</small>
              </div>
              {canUpdate && s.canManage ? (
                <div className="row-actions">
                  <button type="button" className="btn-link" onClick={() => startEdit(s)} disabled={busy}>Edit</button>
                  <button type="button" className="btn-link" onClick={() => resetPassword(s)} disabled={busy}>Reset password</button>
                  {s.isActive
                    ? <button type="button" className="btn-link btn-link-danger" onClick={() => setActive(s, false)} disabled={busy}>Switch off</button>
                    : <button type="button" className="btn-link" onClick={() => setActive(s, true)} disabled={busy}>Switch on</button>}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
        <p className="form-error" role="alert" aria-live="polite">{error}</p>
      </section>

      {showForm ? (
        <section className="panel">
          <h2>{editingId ? "Edit staff member" : "Add staff member"}</h2>
          <form onSubmit={handleSubmit} className="form" noValidate>
            <div className="field">
              <label htmlFor="sname">Full name</label>
              <input id="sname" value={form.name} onChange={set("name")} required />
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="semail">Email (used to sign in)</label>
                <input id="semail" type="email" value={form.email} onChange={set("email")} disabled={Boolean(editingId)} required />
              </div>
              <div className="field">
                <label htmlFor="srole">Role</label>
                <select id="srole" value={form.role} onChange={set("role")}>
                  {roles.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </div>
            </div>

            {isAdminRole ? (
              <p className="muted small">Clinic admins work in all branches.</p>
            ) : (
              <fieldset className="fieldset">
                <legend className="small"><strong>Branches</strong></legend>
                <div className="day-row">
                  {branches.map((b) => (
                    <label key={b.id} className={`day-chip ${form.branchIds.includes(b.id) ? "day-chip-on" : ""}`}>
                      <input type="checkbox" checked={form.branchIds.includes(b.id)} onChange={() => toggleBranch(b.id)} />
                      {b.name}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {!editingId ? (
              <div className="field">
                <label htmlFor="spassword">Starting password (optional)</label>
                <input id="spassword" type="text" value={form.password} onChange={set("password")} autoComplete="off" placeholder="Leave blank to make one" />
              </div>
            ) : null}

            {message ? <p className="form-ok" role="status">{message}</p> : null}
            <div>
              <button type="submit" className="btn btn-primary" disabled={busy || (!editingId && atLimit)}>
                {busy ? "Saving…" : editingId ? "Save changes" : "Add staff member"}
              </button>
            </div>
          </form>
        </section>
      ) : null}
    </div>
  );
}
