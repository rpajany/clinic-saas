"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";

// Archive hides a patient from normal lists but keeps all their records. Restore brings them back.
export default function PatientActions({ patientId, isActive, patientName }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleClick() {
    if (isActive && !window.confirm(`Archive ${patientName}? They will be hidden from the patient list. Their records are kept and you can restore them later.`)) return;
    setBusy(true); setError("");
    const result = await sendJson(`/api/patients/${patientId}`, "PATCH", { action: isActive ? "archive" : "restore" });
    setBusy(false);
    if (!result.ok) return setError(result.error);
    router.refresh();
  }

  return (
    <div>
      <button type="button" className={isActive ? "btn btn-ghost" : "btn btn-primary"} onClick={handleClick} disabled={busy}>
        {busy ? "Saving…" : isActive ? "Archive patient" : "Restore patient"}
      </button>
      <p className="form-error" role="alert">{error}</p>
    </div>
  );
}
