"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";

// Adds a dated note to a finalized consultation. Notes can be added, never changed or removed.
export default function AddendumForm({ consultationId }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (!window.confirm("Add this note? It becomes part of the record and cannot be changed or removed.")) return;
    setBusy(true); setError("");
    const result = await sendJson(`/api/consultations/${consultationId}/addenda`, "POST", { text });
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setText("");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="form" noValidate>
      <div className="field">
        <label htmlFor="addendum">Add a note to this record</label>
        <textarea id="addendum" rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} />
      </div>
      <p className="form-error" role="alert" aria-live="polite">{error}</p>
      <div><button type="submit" className="btn btn-ghost" disabled={busy || text.trim().length < 3}>{busy ? "Adding…" : "Add note"}</button></div>
    </form>
  );
}
