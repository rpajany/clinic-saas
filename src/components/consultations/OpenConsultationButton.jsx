"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";

/**
 * The right consultation button for an appointment:
 *  - a consultation exists: "Continue" (draft, own) or "View" (finalized)
 *  - none yet and the patient is with the doctor (and you are that doctor): "Start consultation"
 *  - otherwise nothing
 */
export default function OpenConsultationButton({ appointmentId, consultation, canConsult, status }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (consultation) {
    const draft = consultation.status === "draft";
    return (
      <Link href={`/dashboard/consultations/${consultation.id}`} className={draft ? "btn btn-primary btn-small" : "btn btn-ghost btn-small"}>
        {draft ? "Continue consultation" : "View consultation"}
      </Link>
    );
  }
  if (!canConsult || status !== "in_consultation") return null;

  async function open() {
    setBusy(true); setError("");
    const result = await sendJson("/api/consultations", "POST", { appointmentId });
    if (!result.ok) { setBusy(false); return setError(result.error); }
    router.push(`/dashboard/consultations/${result.data.consultation.id}`);
  }

  return (
    <span>
      <button type="button" className="btn btn-primary btn-small" onClick={open} disabled={busy}>{busy ? "Opening…" : "Start consultation"}</button>
      {error ? <small className="form-error block" role="alert">{error}</small> : null}
    </span>
  );
}
