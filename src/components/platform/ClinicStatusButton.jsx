"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";

// Suspend or re-activate a clinic. A suspended clinic cannot sign in.
export default function ClinicStatusButton({ clinicId, status, clinicName }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const suspending = status === "active";

  async function handleClick() {
    if (suspending && !window.confirm(`Suspend ${clinicName}? Nobody from this clinic will be able to sign in.`)) return;
    setBusy(true);
    setError("");
    const result = await sendJson(`/api/platform/clinics/${clinicId}`, "PATCH", { status: suspending ? "suspended" : "active" });
    setBusy(false);
    if (!result.ok) return setError(result.error);
    router.refresh();
  }

  return (
    <div>
      <button type="button" className={suspending ? "btn btn-danger" : "btn btn-primary"} onClick={handleClick} disabled={busy}>
        {busy ? "Saving…" : suspending ? "Suspend clinic" : "Activate clinic"}
      </button>
      <p className="form-error" role="alert">{error}</p>
    </div>
  );
}
