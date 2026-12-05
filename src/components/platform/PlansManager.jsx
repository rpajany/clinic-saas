"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";
import StatusBadge from "@/components/ui/StatusBadge";
import { formatMoney } from "@/lib/format";

const EMPTY = {
  code: "", name: "", description: "", currency: "INR", priceMonthly: 0, priceYearly: 0,
  maxBranches: 1, maxUsers: 5, defaultDurationDays: 30, sortOrder: 10, features: "", isActive: true,
};

// Lists all plans and lets the Super Admin create or edit one.
export default function PlansManager({ plans }) {
  const router = useRouter();
  const [editingId, setEditingId] = useState(null); // null = creating a new plan
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const set = (field) => (event) => {
    const value = event.target.type === "checkbox" ? event.target.checked : event.target.value;
    setForm((f) => ({ ...f, [field]: value }));
  };

  function startNew() {
    setEditingId(null); setForm(EMPTY); setError(""); setMessage("");
  }

  function startEdit(plan) {
    setEditingId(plan.id);
    setForm({ ...plan, features: plan.features.join("\n") });
    setError(""); setMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    const url = editingId ? `/api/platform/plans/${editingId}` : "/api/platform/plans";
    const result = await sendJson(url, editingId ? "PATCH" : "POST", form);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setMessage(editingId ? "Plan updated." : "Plan created.");
    if (!editingId) startNew();
    router.refresh();
  }

  const editing = plans.find((p) => p.id === editingId);

  return (
    <div className="split">
      <section className="panel">
        <div className="panel-head">
          <h2>All plans</h2>
          <button type="button" className="btn btn-ghost btn-small" onClick={startNew}>New plan</button>
        </div>
        <ul className="plan-list">
          {plans.map((p) => (
            <li key={p.id}>
              <button type="button" className={`plan-row ${p.id === editingId ? "plan-row-active" : ""}`} onClick={() => startEdit(p)}>
                <span>
                  <strong>{p.name}</strong>
                  <small className="muted">{p.maxBranches} branch{p.maxBranches === 1 ? "" : "es"}, {p.maxUsers} users, {p.defaultDurationDays} days</small>
                </span>
                <span className="plan-price">
                  {p.isTrial ? "Free" : formatMoney(p.priceMonthly, p.currency)}
                  {!p.isActive ? <StatusBadge tone="danger">Off</StatusBadge> : null}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="muted small">Prices start at 0. Open a plan and set your real prices.</p>
      </section>

      <section className="panel">
        <h2>{editing ? `Edit ${editing.name}` : "New plan"}</h2>
        <form onSubmit={handleSubmit} className="form" noValidate>
          <div className="field-row">
            <div className="field">
              <label htmlFor="name">Name</label>
              <input id="name" value={form.name} onChange={set("name")} required />
            </div>
            <div className="field">
              <label htmlFor="code">Code {editing ? "(fixed)" : ""}</label>
              <input id="code" value={form.code} onChange={set("code")} disabled={Boolean(editing)} placeholder="e.g. gold" required />
            </div>
          </div>
          <div className="field">
            <label htmlFor="description">Description</label>
            <input id="description" value={form.description} onChange={set("description")} maxLength={300} />
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="currency">Currency</label>
              <input id="currency" value={form.currency} onChange={set("currency")} maxLength={3} />
            </div>
            <div className="field">
              <label htmlFor="defaultDurationDays">Default days</label>
              <input id="defaultDurationDays" type="number" min="1" value={form.defaultDurationDays} onChange={set("defaultDurationDays")} />
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="priceMonthly">Monthly price</label>
              <input id="priceMonthly" type="number" min="0" step="0.01" value={form.priceMonthly} onChange={set("priceMonthly")} />
            </div>
            <div className="field">
              <label htmlFor="priceYearly">Yearly price</label>
              <input id="priceYearly" type="number" min="0" step="0.01" value={form.priceYearly} onChange={set("priceYearly")} />
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="maxBranches">Branch limit</label>
              <input id="maxBranches" type="number" min="1" value={form.maxBranches} onChange={set("maxBranches")} />
            </div>
            <div className="field">
              <label htmlFor="maxUsers">User limit</label>
              <input id="maxUsers" type="number" min="1" value={form.maxUsers} onChange={set("maxUsers")} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="features">Features (one per line)</label>
            <textarea id="features" rows={3} value={form.features} onChange={set("features")} />
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="sortOrder">Sort order</label>
              <input id="sortOrder" type="number" min="0" value={form.sortOrder} onChange={set("sortOrder")} />
            </div>
            <label className="check check-bottom">
              <input type="checkbox" checked={form.isActive} onChange={set("isActive")} />
              Plan is available
            </label>
          </div>
          <p className="form-error" role="alert" aria-live="polite">{error}</p>
          {message ? <p className="form-ok" role="status">{message}</p> : null}
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Saving…" : editing ? "Save changes" : "Create plan"}
          </button>
        </form>
      </section>
    </div>
  );
}
