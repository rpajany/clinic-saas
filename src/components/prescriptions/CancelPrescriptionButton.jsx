"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";

// Withdraws a prescription (needs a reason). The record stays, marked as cancelled.
export default function CancelPrescriptionButton({ prescriptionId, draft }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleClick() {
    const reason = window.prompt(draft ? "Why are you discarding this draft?" : "Why is this prescription being cancelled? The reason is printed on it.");
    if (reason === null) return;
    setBusy(true); setError("");
    const result = await sendJson(`/api/prescriptions/${prescriptionId}`, "PATCH", { action: "cancel", reason });
    setBusy(false);
    if (!result.ok) return setError(result.error);
    router.refresh();
  }

  return (
    <span>
      <button type="button" className="btn btn-ghost" onClick={handleClick} disabled={busy}>{busy ? "Saving…" : draft ? "Discard draft" : "Cancel prescription"}</button>
      {error ? <small className="form-error block" role="alert">{error}</small> : null}
    </span>
  );
}
