import { minutesOf, timeOf, weekdayKey } from "@/lib/appointments/time";

/**
 * Works out which appointment times a doctor has free on a given day. (Pure, easy to test.)
 *
 * Inputs:
 *   date         the day, "YYYY-MM-DD" (clinic local date)
 *   today        today's date in the clinic's time zone
 *   nowTime      the current clock time in the clinic's time zone, "HH:MM"
 *   blocks       the doctor's weekly working blocks for THIS branch: [{ day, start, end }]
 *   leaves       the doctor's days off: [{ from, to }]
 *   slotMinutes  appointment length
 *   accepting    is the doctor accepting appointments?
 *   taken        times already used: [{ start, end }]
 *
 * Result: { status, slots: [{ start, end, available, reason }] }
 *   status is "ok", "not_accepting", "on_leave", "not_working" or "past".
 */
export function slotsForBlocks(blocks, slotMinutes) {
  const slots = [];
  const sorted = [...blocks].sort((a, b) => a.start.localeCompare(b.start));
  for (const block of sorted) {
    const end = minutesOf(block.end);
    for (let t = minutesOf(block.start); t + slotMinutes <= end; t += slotMinutes) {
      slots.push({ start: timeOf(t), end: timeOf(t + slotMinutes) });
    }
  }
  return slots;
}

export function computeAvailability({ date, today, nowTime, blocks, leaves = [], slotMinutes, accepting = true, taken = [] }) {
  if (!accepting) return { status: "not_accepting", slots: [] };
  if (date < today) return { status: "past", slots: [] };
  if (leaves.some((l) => l.from <= date && date <= l.to)) return { status: "on_leave", slots: [] };

  const todays = blocks.filter((b) => b.day === weekdayKey(date));
  if (todays.length === 0) return { status: "not_working", slots: [] };

  const slots = slotsForBlocks(todays, slotMinutes).map((slot) => {
    const inThePast = date === today && slot.start <= nowTime;
    // Two times overlap when each starts before the other ends.
    const clash = taken.some((t) => t.start < slot.end && slot.start < t.end);
    return { ...slot, available: !inThePast && !clash, reason: inThePast ? "past" : clash ? "booked" : null };
  });
  return { status: "ok", slots };
}

// Is this exact start time one of the free slots? Used by the server before saving a booking.
export function findFreeSlot(availability, startTime) {
  return availability.slots.find((s) => s.start === startTime && s.available) || null;
}

// Short messages for the screens.
export const AVAILABILITY_MESSAGES = {
  not_accepting: "This doctor is not accepting appointments.",
  on_leave: "The doctor is on leave on this day.",
  not_working: "The doctor does not work at this branch on this day.",
  past: "This date is in the past.",
};
