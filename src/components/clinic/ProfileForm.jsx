"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";

// Clinic profile: name, contact details, registration numbers and address.
export default function ProfileForm({ clinic, canEdit }) {
  const router = useRouter();
  const [form, setForm] = useState(clinic);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const setAddress = (field) => (e) => setForm((f) => ({ ...f, address: { ...f.address, [field]: e.target.value } }));

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    const result = await sendJson("/api/clinic", "PATCH", form);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setMessage("Clinic profile saved.");
    router.refresh(); // update the clinic name in the top bar
  }

  return (
    <form onSubmit={handleSubmit} className="form" noValidate>
      <fieldset className="fieldset" disabled={!canEdit || busy}>
        <div className="field">
          <label htmlFor="name">Clinic name</label>
          <input id="name" value={form.name} onChange={set("name")} required />
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" value={form.email} onChange={set("email")} />
          </div>
          <div className="field">
            <label htmlFor="phone">Phone</label>
            <input id="phone" type="tel" value={form.phone} onChange={set("phone")} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="website">Website</label>
          <input id="website" value={form.website} onChange={set("website")} placeholder="https://" />
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="registrationNumber">Registration number</label>
            <input id="registrationNumber" value={form.registrationNumber} onChange={set("registrationNumber")} />
          </div>
          <div className="field">
            <label htmlFor="taxNumber">Tax number (GST / VAT / TRN)</label>
            <input id="taxNumber" value={form.taxNumber} onChange={set("taxNumber")} />
          </div>
        </div>

        <h3>Address</h3>
        <div className="field">
          <label htmlFor="line1">Address line 1</label>
          <input id="line1" value={form.address.line1} onChange={setAddress("line1")} />
        </div>
        <div className="field">
          <label htmlFor="line2">Address line 2</label>
          <input id="line2" value={form.address.line2} onChange={setAddress("line2")} />
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="city">City</label>
            <input id="city" value={form.address.city} onChange={setAddress("city")} />
          </div>
          <div className="field">
            <label htmlFor="state">State / emirate</label>
            <input id="state" value={form.address.state} onChange={setAddress("state")} />
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="postalCode">Postal code</label>
            <input id="postalCode" value={form.address.postalCode} onChange={setAddress("postalCode")} />
          </div>
          <div className="field">
            <label htmlFor="country">Country</label>
            <input id="country" value={form.address.country} onChange={setAddress("country")} />
          </div>
        </div>
      </fieldset>

      <p className="form-error" role="alert" aria-live="polite">{error}</p>
      {message ? <p className="form-ok" role="status">{message}</p> : null}
      {canEdit ? (
        <div><button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button></div>
      ) : (
        <p className="muted small">You can view the profile but not change it.</p>
      )}
    </form>
  );
}
