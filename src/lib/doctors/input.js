import { cleanText, isObjectId } from "@/lib/validators";
import { DAY_ORDER, TIME_PATTERN } from "@/lib/clinic/input";

/**
 * Checks data from the doctor profile and schedule forms. Returns { value } or { error }. (Pure.)
 */
const multiline = (value, max) => String(value ?? "").replace(/\r\n/g, "\n").trim().slice(0, max);

export function parseDoctorProfileInput(body) {
  const fee = body.consultationFee === "" || body.consultationFee === undefined ? 0 : Number(body.consultationFee);
  if (!Number.isFinite(fee) || fee < 0 || fee > 10000000) return { error: "Consultation fee must be 0 or more." };

  let experienceYears = null;
  if (body.experienceYears !== "" && body.experienceYears !== undefined && body.experienceYears !== null) {
    experienceYears = Number(body.experienceYears);
    if (!Number.isInteger(experienceYears) || experienceYears < 0 || experienceYears > 80) {
      return { error: "Experience must be a whole number of years from 0 to 80." };
    }
  }

  let slotMinutes = null;
  if (body.slotMinutes !== "" && body.slotMinutes !== undefined && body.slotMinutes !== null) {
    slotMinutes = Number(body.slotMinutes);
    if (!Number.isInteger(slotMinutes) || slotMinutes < 5 || slotMinutes > 120) {
      return { error: "Appointment length must be a whole number of minutes from 5 to 120." };
    }
  }

  return {
    value: {
      specialty: cleanText(body.specialty, 80),
      qualifications: cleanText(body.qualifications, 120),
      registrationNumber: cleanText(body.registrationNumber, 40),
      experienceYears,
      consultationFee: Math.round(fee * 100) / 100,
      bio: multiline(body.bio, 500),
      isAcceptingAppointments: body.isAcceptingAppointments !== false,
      slotMinutes,
    },
  };
}

// "2026-03-08" must be a real calendar date.
export function isDateString(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(text))) return false;
  const d = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === text;
}

/**
 * Weekly working blocks. Rules:
 *  - the branch must be one the doctor works in (allowedBranchIds)
 *  - the day must be mon..sun, times like 09:00, end after start
 *  - a doctor cannot be in two places at once, so blocks on the same day may not overlap
 *    (even in different branches)
 * Returns the blocks sorted by day and time.
 */
export function parseScheduleInput(rawBlocks, allowedBranchIds) {
  if (!Array.isArray(rawBlocks)) return { error: "The schedule is not valid." };
  if (rawBlocks.length > 100) return { error: "A schedule can have up to 100 time blocks." };

  const allowed = new Set(allowedBranchIds.map(String));
  const blocks = [];
  for (const raw of rawBlocks) {
    const branchId = String(raw?.branchId ?? "");
    const day = String(raw?.day ?? "");
    const start = String(raw?.start ?? "");
    const end = String(raw?.end ?? "");
    if (!isObjectId(branchId) || !allowed.has(branchId)) return { error: "Choose a branch the doctor works in." };
    if (!DAY_ORDER.includes(day)) return { error: "Choose a valid day of the week." };
    if (!TIME_PATTERN.test(start) || !TIME_PATTERN.test(end)) return { error: "Enter times like 09:00." };
    if (end <= start) return { error: "Each time block must end after it starts." };
    blocks.push({ branchId, day, start, end });
  }

  blocks.sort((a, b) => DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day) || a.start.localeCompare(b.start));

  for (let i = 1; i < blocks.length; i++) {
    const prev = blocks[i - 1], cur = blocks[i];
    if (prev.day === cur.day && cur.start < prev.end) {
      return { error: `Time blocks overlap on ${cur.day.toUpperCase()} (${prev.start}-${prev.end} and ${cur.start}-${cur.end}).` };
    }
  }
  return { value: blocks };
}

// Days off: each has a from date, a to date (same day or later) and an optional reason.
export function parseLeavesInput(rawLeaves) {
  if (rawLeaves === undefined) return { value: [] };
  if (!Array.isArray(rawLeaves)) return { error: "The time off list is not valid." };
  if (rawLeaves.length > 50) return { error: "You can list up to 50 time-off periods." };

  const leaves = [];
  for (const raw of rawLeaves) {
    const from = String(raw?.from ?? "");
    const to = String(raw?.to ?? "") || from;
    if (!isDateString(from) || !isDateString(to)) return { error: "Enter valid dates for time off." };
    if (to < from) return { error: "A time-off period cannot end before it starts." };
    leaves.push({ from, to, reason: cleanText(raw?.reason, 100) });
  }
  leaves.sort((a, b) => a.from.localeCompare(b.from));
  return { value: leaves };
}

// Which weekdays have working time, in week order, e.g. ["mon","tue","sat"].
export function workingDaysOf(blocks) {
  const days = new Set((blocks || []).map((b) => b.day));
  return DAY_ORDER.filter((d) => days.has(d));
}
