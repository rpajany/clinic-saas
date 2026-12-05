"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";

// Assign a plan to a clinic, extend the current period, or cancel the subscription.
export default function SubscriptionForm({ clinicId, plans, canCancel }) {
  const router = useRouter();
  const usable = plans.filter((p) => p.isActive);
  const first = usable.find((p) => !p.isTrial) || usable[0];

  const [planId, setPlanId] = useState(first?.id || "");
  const [days, setDays] = useState(first?.defaultDurationDays || 30);
  const [billingCycle, setBillingCycle] = useState("monthly");
  const [extend, setExtend] = useState(false);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const selected = usable.find((p) => p.id === planId);

  function handlePlanChange(event) {
    const plan = usable.find((p) => p.id === event.target.value);
    setPlanId(event.target.value);
    if (plan) setDays(plan.defaultDurationDays);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError(""); setMessage(""); setBusy(true);
    const result = await sendJson(`/api/platform/clinics/${clinicId}/subscription`, "POST", {
      planId, days: Number(days), billingCycle, extend, notes,
    });
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setMessage("Subscription saved.");
    setNotes("");
    router.refresh();
  }

  async function handleCancel() {
    if (!window.confirm("Cancel this subscription? The clinic will be locked out until you assign a new one.")) return;
    setBusy(true); setError(""); setMessage("");
    const result = await sendJson(`/api/platform/clinics/${clinicId}/subscription`, "PATCH", { action: "cancel" });
    setBusy(false);
    if (!result.ok) return setError(result.error);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="form" noValidate>
      <div className="field-row">
        <div className="field">
          <label htmlFor="planId">Plan</label>
          <select id="planId" value={planId} onChange={handlePlanChange}>
            {usable.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="days">Days</label>
          <input id="days" type="number" min="1" max="3650" value={days} onChange={(e) => setDays(e.target.value)} required />
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="billingCycle">Billing cycle</label>
          <select id="billingCycle" value={selected?.isTrial ? "trial" : billingCycle} onChange={(e) => setBillingCycle(e.target.value)} disabled={selected?.isTrial}>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
            <option value="custom">Custom</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="notes">Note (optional)</label>
          <input id="notes" type="text" maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. paid by bank transfer" />
        </div>
      </div>
      <label className="check">
        <input type="checkbox" checked={extend} onChange={(e) => setExtend(e.target.checked)} />
        Add these days after the current end date (extend)
      </label>
      <p className="form-error" role="alert" aria-live="polite">{error}</p>
      {message ? <p className="form-ok" role="status">{message}</p> : null}
      <div className="button-row">
        <button type="submit" className="btn btn-primary" disabled={busy || !planId}>{busy ? "Saving…" : "Save subscription"}</button>
        {canCancel ? <button type="button" className="btn btn-ghost" onClick={handleCancel} disabled={busy}>Cancel subscription</button> : null}
      </div>
    </form>
  );
}
