"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";
import { GENDERS, BLOOD_GROUPS } from "@/config/patient-options";

const BLANK = {
  firstName: "", lastName: "", gender: "unknown", dateOfBirth: "", ageYears: "",
  phone: "", email: "", bloodGroup: "", notes: "",
  address: { line1: "", line2: "", city: "", state: "", postalCode: "", country: "" },
  emergencyContact: { name: "", phone: "", relation: "" },
};

// Register a new patient (mode "create") or edit an existing one (mode "edit").
export default function PatientForm({ mode = "create", patient, ageNow }) {
  const router = useRouter();
  const [form, setForm] = useState(() => {
    if (!patient) return BLANK;
    // When the birth date was only a guess, show the age instead of a made-up date.
    return {
      ...BLANK, ...patient,
      dateOfBirth: patient.dobEstimated || !patient.dateOfBirth ? "" : String(patient.dateOfBirth).slice(0, 10),
      ageYears: patient.dobEstimated ? ageNow ?? "" : "",
    };
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const setIn = (group, field) => (e) => setForm((f) => ({ ...f, [group]: { ...f[group], [field]: e.target.value } }));

  async function save(confirmDuplicate) {
    setBusy(true); setError("");
    const url = mode === "edit" ? `/api/patients/${patient.id}` : "/api/patients";
    const result = await sendJson(url, mode === "edit" ? "PATCH" : "POST", { ...form, confirmDuplicate });
    setBusy(false);

    // Same phone number as another patient: ask before saving.
    if (!result.ok && result.code === "duplicate") {
      if (window.confirm(`${result.error}\n\nSave this patient anyway?`)) return save(true);
      return;
    }
    if (!result.ok) return setError(result.error);

    const id = mode === "edit" ? patient.id : result.data.patient.id;
    router.push(`/dashboard/patients/${id}`);
    router.refresh();
  }

  function handleSubmit(event) {
    event.preventDefault();
    save(false);
  }

  return (
    <form onSubmit={handleSubmit} className="form" noValidate>
      <fieldset className="fieldset" disabled={busy}>
        <h3>Personal details</h3>
        <div className="field-row">
          <div className="field">
            <label htmlFor="firstName">First name</label>
            <input id="firstName" value={form.firstName} onChange={set("firstName")} autoComplete="off" required />
          </div>
          <div className="field">
            <label htmlFor="lastName">Last name</label>
            <input id="lastName" value={form.lastName} onChange={set("lastName")} autoComplete="off" />
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="gender">Gender</label>
            <select id="gender" value={form.gender} onChange={set("gender")}>
              {GENDERS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="bloodGroup">Blood group</label>
            <select id="bloodGroup" value={form.bloodGroup} onChange={set("bloodGroup")}>
              <option value="">Not known</option>
              {BLOOD_GROUPS.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="dateOfBirth">Date of birth</label>
            <input id="dateOfBirth" type="date" value={form.dateOfBirth} onChange={set("dateOfBirth")} />
          </div>
          <div className="field">
            <label htmlFor="ageYears">Or age in years</label>
            <input id="ageYears" type="number" min="0" max="130" value={form.ageYears} onChange={set("ageYears")} disabled={Boolean(form.dateOfBirth)} />
          </div>
        </div>

        <h3>Contact</h3>
        <div className="field-row">
          <div className="field">
            <label htmlFor="phone">Phone</label>
            <input id="phone" type="tel" value={form.phone} onChange={set("phone")} autoComplete="off" />
          </div>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" value={form.email} onChange={set("email")} autoComplete="off" />
          </div>
        </div>
        <div className="field">
          <label htmlFor="line1">Address line 1</label>
          <input id="line1" value={form.address.line1} onChange={setIn("address", "line1")} />
        </div>
        <div className="field">
          <label htmlFor="line2">Address line 2</label>
          <input id="line2" value={form.address.line2} onChange={setIn("address", "line2")} />
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="city">City</label>
            <input id="city" value={form.address.city} onChange={setIn("address", "city")} />
          </div>
          <div className="field">
            <label htmlFor="state">State / emirate</label>
            <input id="state" value={form.address.state} onChange={setIn("address", "state")} />
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="postalCode">Postal code</label>
            <input id="postalCode" value={form.address.postalCode} onChange={setIn("address", "postalCode")} />
          </div>
          <div className="field">
            <label htmlFor="country">Country</label>
            <input id="country" value={form.address.country} onChange={setIn("address", "country")} />
          </div>
        </div>

        <h3>Emergency contact</h3>
        <div className="field-row">
          <div className="field">
            <label htmlFor="ecName">Name</label>
            <input id="ecName" value={form.emergencyContact.name} onChange={setIn("emergencyContact", "name")} />
          </div>
          <div className="field">
            <label htmlFor="ecRelation">Relation</label>
            <input id="ecRelation" value={form.emergencyContact.relation} onChange={setIn("emergencyContact", "relation")} placeholder="e.g. spouse" />
          </div>
        </div>
        <div className="field">
          <label htmlFor="ecPhone">Phone</label>
          <input id="ecPhone" type="tel" value={form.emergencyContact.phone} onChange={setIn("emergencyContact", "phone")} />
        </div>

        <div className="field">
          <label htmlFor="notes">Notes</label>
          <textarea id="notes" rows={3} maxLength={500} value={form.notes} onChange={set("notes")} />
        </div>
      </fieldset>

      <p className="form-error" role="alert" aria-live="polite">{error}</p>
      <div className="button-row">
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Saving…" : mode === "edit" ? "Save changes" : "Register patient"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => router.back()} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}
