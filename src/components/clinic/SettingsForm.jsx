"use client";

import { useState } from "react";
import { sendJson } from "@/lib/client-api";
import { REMINDER_CHANNELS } from "@/config/appointment-options";

// Clinic settings: time zone, currency, working hours, appointment slot, invoice prefix and tax.
export default function SettingsForm({ settings, timezones, currencies, weekDays, canEdit }) {
  const [form, setForm] = useState({ ...settings, taxPercent: settings.taxPercent ?? 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const setCheck = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.checked }));

  function toggleDay(key) {
    setForm((f) => ({
      ...f,
      workingDays: f.workingDays.includes(key) ? f.workingDays.filter((d) => d !== key) : [...f.workingDays, key],
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    const result = await sendJson("/api/clinic/settings", "PATCH", form);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setMessage("Settings saved.");
  }

  // Keep a saved currency in the list even if it is not one of the common ones.
  const currencyList = currencies.includes(form.currency) ? currencies : [form.currency, ...currencies];

  return (
    <form onSubmit={handleSubmit} className="form" noValidate>
      <fieldset className="fieldset" disabled={!canEdit || busy}>
        <h3>Region</h3>
        <div className="field-row">
          <div className="field">
            <label htmlFor="timezone">Time zone</label>
            <select id="timezone" value={form.timezone} onChange={set("timezone")}>
              {timezones.map((z) => <option key={z} value={z}>{z}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="currency">Currency</label>
            <select id="currency" value={form.currency} onChange={set("currency")}>
              {currencyList.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <h3>Working hours</h3>
        <div className="day-row" role="group" aria-label="Working days">
          {weekDays.map((d) => (
            <label key={d.key} className={`day-chip ${form.workingDays.includes(d.key) ? "day-chip-on" : ""}`}>
              <input type="checkbox" checked={form.workingDays.includes(d.key)} onChange={() => toggleDay(d.key)} />
              {d.label.slice(0, 3)}
            </label>
          ))}
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="openTime">Opens at</label>
            <input id="openTime" type="time" value={form.openTime} onChange={set("openTime")} />
          </div>
          <div className="field">
            <label htmlFor="closeTime">Closes at</label>
            <input id="closeTime" type="time" value={form.closeTime} onChange={set("closeTime")} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="slotMinutes">Appointment slot (minutes)</label>
          <input id="slotMinutes" type="number" min="5" max="120" step="1" value={form.slotMinutes} onChange={set("slotMinutes")} />
        </div>

        <h3>Billing</h3>
        <div className="field-row">
          <div className="field">
            <label htmlFor="invoicePrefix">Invoice prefix</label>
            <input id="invoicePrefix" value={form.invoicePrefix} onChange={set("invoicePrefix")} maxLength={8} />
          </div>
          <div className="field">
            <label htmlFor="taxPercent">Default tax (%)</label>
            <input id="taxPercent" type="number" min="0" max="100" step="0.01" value={form.taxPercent} onChange={set("taxPercent")} />
          </div>
        </div>

        <h3>Appointment reminders</h3>
        <label className="check">
          <input type="checkbox" checked={Boolean(form.reminderEnabled)} onChange={setCheck("reminderEnabled")} />
          Remind patients before their appointment
        </label>
        <div className="field-row">
          <div className="field">
            <label htmlFor="reminderHoursBefore">Hours before</label>
            <input id="reminderHoursBefore" type="number" min="1" max="168" value={form.reminderHoursBefore} onChange={set("reminderHoursBefore")} />
          </div>
          <div className="field">
            <label htmlFor="reminderChannel">Send by</label>
            <select id="reminderChannel" value={form.reminderChannel} onChange={set("reminderChannel")}>
              {REMINDER_CHANNELS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
        </div>
        <p className="muted small">The reminder time is saved with each appointment now. Sending by SMS and WhatsApp is added in V13.</p>

        <h3>Printed prescriptions</h3>
        <div className="field-row">
          <div className="field">
            <label htmlFor="printPaper">Paper size</label>
            <select id="printPaper" value={form.printPaper} onChange={set("printPaper")}>
              <option value="a4">A4</option>
              <option value="a5">A5</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="printHeader">Top of the page</label>
            <select id="printHeader" value={form.printHeader} onChange={set("printHeader")}>
              <option value="full">Print the clinic details</option>
              <option value="blank">Leave empty (pre-printed letterhead)</option>
            </select>
          </div>
        </div>
        <div className="field">
          <label htmlFor="prescriptionFooter">Footer text (optional)</label>
          <input id="prescriptionFooter" maxLength={200} value={form.prescriptionFooter} onChange={set("prescriptionFooter")} placeholder="e.g. Valid for 30 days from the date of issue" />
        </div>
      </fieldset>

      <p className="form-error" role="alert" aria-live="polite">{error}</p>
      {message ? <p className="form-ok" role="status">{message}</p> : null}
      {canEdit ? (
        <div><button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save settings"}</button></div>
      ) : (
        <p className="muted small">You can view the settings but not change them.</p>
      )}
    </form>
  );
}
