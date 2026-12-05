"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";
import { DOCUMENT_CATEGORIES } from "@/config/patient-options";
import { formatDate } from "@/lib/format";

const CATEGORY_LABEL = Object.fromEntries(DOCUMENT_CATEGORIES.map((c) => [c.value, c.label]));
const INLINE = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);

function formatSize(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

// Upload, open, download and delete a patient's documents.
export default function DocumentsPanel({ patientId, documents, canUpload, maxMb, archived }) {
  const router = useRouter();
  const fileInput = useRef(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("other");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleUpload(event) {
    event.preventDefault();
    setError(""); setMessage("");
    const file = fileInput.current?.files?.[0];
    if (!file) return setError("Choose a file first.");
    if (file.size > maxMb * 1024 * 1024) return setError(`The file is too large. The limit is ${maxMb} MB.`);

    setBusy(true);
    const data = new FormData();
    data.append("file", file);
    data.append("title", title);
    data.append("category", category);
    try {
      const response = await fetch(`/api/patients/${patientId}/documents`, { method: "POST", body: data });
      const result = await response.json();
      if (!result.success) {
        setError(result.error || "Upload failed.");
      } else {
        setMessage("Document uploaded.");
        setTitle(""); setCategory("other");
        fileInput.current.value = "";
        router.refresh();
      }
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    }
    setBusy(false);
  }

  async function handleDelete(doc) {
    if (!window.confirm(`Delete "${doc.title}"? This cannot be undone.`)) return;
    setBusy(true); setError(""); setMessage("");
    const result = await sendJson(`/api/patients/${patientId}/documents/${doc.id}`, "DELETE");
    setBusy(false);
    if (!result.ok) return setError(result.error);
    router.refresh();
  }

  return (
    <div>
      {canUpload && !archived ? (
        <form onSubmit={handleUpload} className="form upload-form" noValidate>
          <div className="field-row">
            <div className="field">
              <label htmlFor="docFile">File (PDF, JPG, PNG, WebP, DOC, DOCX, up to {maxMb} MB)</label>
              <input id="docFile" type="file" ref={fileInput} accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx" />
            </div>
            <div className="field">
              <label htmlFor="docCategory">Type</label>
              <select id="docCategory" value={category} onChange={(e) => setCategory(e.target.value)}>
                {DOCUMENT_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="docTitle">Title (optional)</label>
            <input id="docTitle" value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Blood test, 12 March" />
          </div>
          <div><button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Working…" : "Upload document"}</button></div>
        </form>
      ) : null}

      <p className="form-error" role="alert" aria-live="polite">{error}</p>
      {message ? <p className="form-ok" role="status">{message}</p> : null}

      {documents.length === 0 ? (
        <p className="muted">No documents yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Document</th><th>Type</th><th>Size</th><th>Added</th><th></th></tr></thead>
            <tbody>
              {documents.map((d) => (
                <tr key={d.id}>
                  <td>{d.title}<small className="muted block">{d.fileName}</small></td>
                  <td>{CATEGORY_LABEL[d.category] || "Other"}</td>
                  <td>{formatSize(d.size)}</td>
                  <td>{formatDate(d.createdAt)}</td>
                  <td className="row-actions">
                    {INLINE.has(d.contentType) ? (
                      <a className="btn-link" href={`/api/patients/${patientId}/documents/${d.id}?inline=1`} target="_blank" rel="noopener noreferrer">Open</a>
                    ) : null}
                    <a className="btn-link" href={`/api/patients/${patientId}/documents/${d.id}`}>Download</a>
                    {canUpload ? <button type="button" className="btn-link btn-link-danger" onClick={() => handleDelete(d)} disabled={busy}>Delete</button> : null}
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
