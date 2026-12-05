"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";
import { WEEK_DAYS } from "@/config/clinic-options";

// Weekly working hours per branch, plus days off.
// Several time blocks per day are allowed (for example 09:00-13:00 and 16:00-19:00).
export default function ScheduleEditor({ doctorId, branches, initialBlocks, initialLeaves, clinic, canEdit }) {
  const router = useRouter();
  const activeBranches = branches.filter((b) => b.isActive);
  const [blocks, setBlocks] = useState(initialBlocks);
  const [leaves, setLeaves] = useState(initialLeaves);
  const [branchId, setBranchId] = useState(activeBranches[0]?.id || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  if (activeBranches.length === 0) {
    return <p className="muted">This doctor is not assigned to an active branch yet. Assign a branch on the Staff page first.</p>;
  }

  const branchName = Object.fromEntries(branches.map((b) => [b.id, b.name]));
  const touch = () => { setMessage(""); setError(""); };

  function addBlock(day) {
    touch();
    setBlocks((all) => [...all, { branchId, day, start: clinic.openTime, end: clinic.closeTime }]);
  }
  function changeBlock(index, field, value) {
    touch();
    setBlocks((all) => all.map((b, i) => (i === index ? { ...b, [field]: value } : b)));
  }
  function removeBlock(index) {
    touch();
    setBlocks((all) => all.filter((_, i) => i !== index));
  }
  // Fill this branch with the clinic's working days and hours.
  function useClinicHours() {
    touch();
    setBlocks((all) => [
      ...all.filter((b) => b.branchId !== branchId),
      ...clinic.workingDays.map((day) => ({ branchId, day, start: clinic.openTime, end: clinic.closeTime })),
    ]);
  }

  function addLeave() { touch(); setLeaves((all) => [...all, { from: "", to: "", reason: "" }]); }
  function changeLeave(index, field, value) { touch(); setLeaves((all) => all.map((l, i) => (i === index ? { ...l, [field]: value } : l))); }
  function removeLeave(index) { touch(); setLeaves((all) => all.filter((_, i) => i !== index)); }

  async function save() {
    setBusy(true); setError(""); setMessage("");
    const result = await sendJson(`/api/doctors/${doctorId}/schedule`, "PATCH", { blocks, leaves });
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setMessage("Schedule saved.");
    router.refresh();
  }

  return (
    <div>
      {activeBranches.length > 1 ? (
        <div className="tabs" role="tablist" aria-label="Branch">
          {activeBranches.map((b) => (
            <button key={b.id} type="button" role="tab" aria-selected={b.id === branchId} className={`tab ${b.id === branchId ? "tab-on" : ""}`} onClick={() => setBranchId(b.id)}>
              {b.name}
            </button>
          ))}
        </div>
      ) : null}

      <div className="schedule">
        {WEEK_DAYS.map((d) => {
          const here = blocks.map((b, index) => ({ ...b, index })).filter((b) => b.day === d.key && b.branchId === branchId);
          const elsewhere = blocks.filter((b) => b.day === d.key && b.branchId !== branchId);
          return (
            <div key={d.key} className="schedule-row">
              <div className="schedule-day">{d.label}</div>
              <div className="schedule-ranges">
                {here.length === 0 ? <span className="muted small">Not working</span> : null}
                {here.map((b) => (
                  <div key={b.index} className="range-row">
                    <input type="time" aria-label={`${d.label} start`} value={b.start} onChange={(e) => changeBlock(b.index, "start", e.target.value)} disabled={!canEdit} />
                    <span aria-hidden="true">to</span>
                    <input type="time" aria-label={`${d.label} end`} value={b.end} onChange={(e) => changeBlock(b.index, "end", e.target.value)} disabled={!canEdit} />
                    {canEdit ? <button type="button" className="btn-link btn-link-danger" onClick={() => removeBlock(b.index)}>Remove</button> : null}
                  </div>
                ))}
                {elsewhere.map((b, i) => (
                  <small key={i} className="muted block">{branchName[b.branchId]}: {b.start} to {b.end}</small>
                ))}
              </div>
              {canEdit ? <button type="button" className="btn-link" onClick={() => addBlock(d.key)}>Add hours</button> : <span />}
            </div>
          );
        })}
      </div>
      {canEdit ? <p><button type="button" className="btn btn-ghost btn-small" onClick={useClinicHours}>Use clinic hours for this branch</button></p> : null}

      <h3>Time off</h3>
      {leaves.length === 0 ? <p className="muted small">No time off listed.</p> : null}
      {leaves.map((l, index) => (
        <div key={index} className="range-row leave-row">
          <input type="date" aria-label="Time off from" value={l.from} onChange={(e) => changeLeave(index, "from", e.target.value)} disabled={!canEdit} />
          <span aria-hidden="true">to</span>
          <input type="date" aria-label="Time off until" value={l.to} onChange={(e) => changeLeave(index, "to", e.target.value)} disabled={!canEdit} />
          <input type="text" aria-label="Reason" placeholder="Reason (optional)" maxLength={100} value={l.reason} onChange={(e) => changeLeave(index, "reason", e.target.value)} disabled={!canEdit} />
          {canEdit ? <button type="button" className="btn-link btn-link-danger" onClick={() => removeLeave(index)}>Remove</button> : null}
        </div>
      ))}
      {canEdit ? <p><button type="button" className="btn btn-ghost btn-small" onClick={addLeave}>Add time off</button></p> : null}

      <p className="form-error" role="alert" aria-live="polite">{error}</p>
      {message ? <p className="form-ok" role="status">{message}</p> : null}
      {canEdit ? <div><button type="button" className="btn btn-primary" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save schedule"}</button></div> : null}
    </div>
  );
}
