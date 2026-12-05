"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";
import { StateBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/format";

// Issue, copy and revoke license keys for one clinic.
export default function LicensePanel({ clinicId, licenses, canIssue }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  async function issue() {
    setBusy(true); setError("");
    const result = await sendJson(`/api/platform/clinics/${clinicId}/licenses`, "POST", {});
    setBusy(false);
    if (!result.ok) return setError(result.error);
    router.refresh();
  }

  async function setStatus(id, status) {
    if (status === "revoked" && !window.confirm("Revoke this license key?")) return;
    setBusy(true); setError("");
    const result = await sendJson(`/api/platform/licenses/${id}`, "PATCH", { status });
    setBusy(false);
    if (!result.ok) return setError(result.error);
    router.refresh();
  }

  async function copy(key) {
    try {
      await navigator.clipboard.writeText(key);
      setCopied(key);
      setTimeout(() => setCopied(""), 1500);
    } catch {
      setError("Could not copy. Select the key and copy it by hand.");
    }
  }

  return (
    <div>
      <div className="button-row">
        <button type="button" className="btn btn-primary" onClick={issue} disabled={busy || !canIssue}>
          {busy ? "Working…" : "Issue new license key"}
        </button>
        {!canIssue ? <span className="muted small">Assign an active subscription first.</span> : null}
      </div>
      <p className="form-error" role="alert" aria-live="polite">{error}</p>

      {licenses.length === 0 ? (
        <p className="muted">No license keys yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Key</th><th>Status</th><th>Limits</th><th>Expires</th><th></th></tr>
            </thead>
            <tbody>
              {licenses.map((l) => (
                <tr key={l.id}>
                  <td><code className="key">{l.key}</code></td>
                  <td><StateBadge status={l.status} /></td>
                  <td>{l.maxBranches} branch{l.maxBranches === 1 ? "" : "es"}, {l.maxUsers} users</td>
                  <td>{formatDate(l.expiresAt)}</td>
                  <td className="row-actions">
                    <button type="button" className="btn-link" onClick={() => copy(l.key)}>{copied === l.key ? "Copied" : "Copy"}</button>
                    {l.status === "revoked" ? (
                      <button type="button" className="btn-link" onClick={() => setStatus(l.id, "active")} disabled={busy}>Restore</button>
                    ) : (
                      <button type="button" className="btn-link btn-link-danger" onClick={() => setStatus(l.id, "revoked")} disabled={busy}>Revoke</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
