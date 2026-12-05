"use client";

import { useEffect, useState } from "react";

// Shows a doctor's times for one day. Free times can be chosen; taken and past times are greyed out.
// refreshKey: change it to reload the times (for example after "that time was just taken").
export default function SlotPicker({ doctorId, date, branchId, excludeId, value, onChange, refreshKey = 0 }) {
  const [state, setState] = useState({ loading: false, error: "", message: "", slots: [], slotMinutes: 0 });

  useEffect(() => {
    if (!doctorId || !date) {
      setState({ loading: false, error: "", message: "", slots: [], slotMinutes: 0 });
      return undefined;
    }
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: "" }));

    const params = new URLSearchParams({ doctorId, date });
    if (branchId) params.set("branchId", branchId);
    if (excludeId) params.set("exclude", excludeId);

    fetch(`/api/appointments/slots?${params}`)
      .then((response) => response.json())
      .then((json) => {
        if (cancelled) return;
        if (!json.success) {
          setState({ loading: false, error: json.error || "Could not load the times.", message: "", slots: [], slotMinutes: 0 });
          onChange("");
          return;
        }
        const d = json.data;
        setState({ loading: false, error: "", message: d.message, slots: d.slots, slotMinutes: d.slotMinutes });
        // The chosen time may have been taken since: clear it.
        if (value && !d.slots.some((s) => s.start === value && s.available)) onChange("");
      })
      .catch(() => {
        if (!cancelled) setState({ loading: false, error: "Could not reach the server.", message: "", slots: [], slotMinutes: 0 });
      });

    return () => { cancelled = true; };
    // value and onChange are left out on purpose: we only reload when the doctor, date or branch changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctorId, date, branchId, excludeId, refreshKey]);

  if (!doctorId || !date) return <p className="muted small">Choose a doctor and a date to see the free times.</p>;
  if (state.loading) return <p className="muted small">Loading times…</p>;
  if (state.error) return <p className="form-error" role="alert">{state.error}</p>;
  if (state.message) return <p className="muted">{state.message}</p>;

  const free = state.slots.filter((s) => s.available).length;
  return (
    <div>
      <p className="muted small">{free} free of {state.slots.length} times ({state.slotMinutes} minutes each)</p>
      <div className="slot-grid" role="group" aria-label="Appointment times">
        {state.slots.map((s) => (
          <button
            key={s.start}
            type="button"
            className={`slot ${value === s.start ? "slot-on" : ""}`}
            disabled={!s.available}
            aria-pressed={value === s.start}
            title={s.reason === "booked" ? "Already booked" : s.reason === "past" ? "Time has passed" : ""}
            onClick={() => onChange(s.start)}
          >
            {s.start}
          </button>
        ))}
      </div>
    </div>
  );
}
