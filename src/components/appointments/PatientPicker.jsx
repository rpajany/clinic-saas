"use client";

import { useEffect, useRef, useState } from "react";
import { sendJson } from "@/lib/client-api";

const BLANK = { firstName: "", lastName: "", phone: "", ageYears: "" };

// Search for a patient by name, number or phone, or register a new one in a few fields.
// value = the chosen patient { id, patientNumber, name, phone } or null.
export default function PatientPicker({ value, onChange, canRegister }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [quick, setQuick] = useState(false);
  const [form, setForm] = useState(BLANK);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const latest = useRef(0);

  // Search 300 ms after the person stops typing. Old answers that arrive late are ignored.
  useEffect(() => {
    if (value) return undefined;
    const q = query.trim();
    if (q.length < 2) { setResults([]); return undefined; }
    const mine = ++latest.current;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const response = await fetch(`/api/patients/search?q=${encodeURIComponent(q)}`);
        const json = await response.json();
        if (mine === latest.current) setResults(json.success ? json.data.patients : []);
      } catch {
        if (mine === latest.current) setResults([]);
      }
      if (mine === latest.current) setSearching(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [query, value]);

  const setField = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  async function register(confirmDuplicate) {
    setBusy(true); setError("");
    const result = await sendJson("/api/patients", "POST", { ...form, confirmDuplicate });
    setBusy(false);
    if (!result.ok && result.code === "duplicate") {
      if (window.confirm(`${result.error}\n\nRegister this patient anyway?`)) return register(true);
      return undefined;
    }
    if (!result.ok) return setError(result.error);
    onChange({
      id: result.data.patient.id,
      patientNumber: result.data.patient.patientNumber,
      name: [form.firstName, form.lastName].filter(Boolean).join(" "),
      phone: form.phone,
    });
    setQuick(false); setForm(BLANK);
    return undefined;
  }

  // Enter must not submit the whole booking form from inside the search or quick-register fields.
  const stopEnter = (e) => { if (e.key === "Enter") e.preventDefault(); };

  if (value) {
    return (
      <div className="picked">
        <div>
          <strong>{value.name}</strong> <code>{value.patientNumber}</code>
          {value.phone ? <small className="muted block">{value.phone}</small> : null}
        </div>
        <button type="button" className="btn-link" onClick={() => { onChange(null); setQuery(""); }}>Change</button>
      </div>
    );
  }

  return (
    <div className="picker" onKeyDown={stopEnter}>
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, patient number or phone" aria-label="Search patients" autoComplete="off" />
      {searching ? <p className="muted small">Searching…</p> : null}
      {results.length > 0 ? (
        <ul className="picker-results">
          {results.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => onChange(p)}>
                <strong>{p.name}</strong> <code>{p.patientNumber}</code>
                <small className="muted block">{[p.age !== "-" ? p.age : "", p.phone].filter(Boolean).join(", ")}</small>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {query.trim().length >= 2 && !searching && results.length === 0 ? <p className="muted small">No patient found.</p> : null}

      {canRegister ? (
        quick ? (
          <div className="quick-register">
            <div className="field-row">
              <div className="field"><label htmlFor="qrFirst">First name</label><input id="qrFirst" value={form.firstName} onChange={setField("firstName")} /></div>
              <div className="field"><label htmlFor="qrLast">Last name</label><input id="qrLast" value={form.lastName} onChange={setField("lastName")} /></div>
            </div>
            <div className="field-row">
              <div className="field"><label htmlFor="qrPhone">Phone</label><input id="qrPhone" type="tel" value={form.phone} onChange={setField("phone")} /></div>
              <div className="field"><label htmlFor="qrAge">Age (years)</label><input id="qrAge" type="number" min="0" max="130" value={form.ageYears} onChange={setField("ageYears")} /></div>
            </div>
            <p className="form-error" role="alert" aria-live="polite">{error}</p>
            <div className="button-row">
              <button type="button" className="btn btn-primary btn-small" onClick={() => register(false)} disabled={busy}>{busy ? "Saving…" : "Register and select"}</button>
              <button type="button" className="btn btn-ghost btn-small" onClick={() => { setQuick(false); setError(""); }}>Cancel</button>
            </div>
          </div>
        ) : (
          <button type="button" className="btn-link" onClick={() => setQuick(true)}>New patient? Register quickly</button>
        )
      ) : null}
    </div>
  );
}
