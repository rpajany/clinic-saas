/**
 * Date and time helpers. (Pure functions, easy to test.)
 *
 * Every clinic has a time zone. Appointments are written as the clinic's LOCAL date ("2026-12-05")
 * and time ("09:30"), because that is how staff and patients talk about them.
 * When an exact moment is needed (for reminders) we convert it with zonedToUtc().
 */
const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

const pad = (n) => String(n).padStart(2, "0");

// What is the date and clock time in this time zone right now?
function partsInZone(timeZone, instant) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(instant);
  const get = (type) => Number(parts.find((p) => p.type === type).value);
  return { year: get("year"), month: get("month"), day: get("day"), hour: get("hour"), minute: get("minute"), second: get("second") };
}

// Today's date in the clinic's time zone, as "YYYY-MM-DD".
export function todayInZone(timeZone, now = new Date()) {
  const p = partsInZone(timeZone, now);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

// The current clock time in the clinic's time zone, as "HH:MM".
export function timeInZone(timeZone, now = new Date()) {
  const p = partsInZone(timeZone, now);
  return `${pad(p.hour)}:${pad(p.minute)}`;
}

// How many minutes the time zone is ahead of UTC at a given moment (India = 330).
function offsetMinutes(timeZone, utcMs) {
  const p = partsInZone(timeZone, new Date(utcMs));
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return Math.round((asUtc - utcMs) / 60000);
}

// Turns a local date + time in a time zone into the exact UTC moment.
export function zonedToUtc(date, time, timeZone) {
  const [y, m, d] = date.split("-").map(Number);
  const [h, min] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, h, min);
  const first = offsetMinutes(timeZone, guess);
  let utc = guess - first * 60000;
  // Around daylight-saving changes the offset can differ; check once more.
  const second = offsetMinutes(timeZone, utc);
  if (second !== first) utc = guess - second * 60000;
  return new Date(utc);
}

// "2026-12-05" must be a real calendar date.
export function isValidDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(text))) return false;
  const d = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === text;
}

// "mon", "tue" ... for a date.
export function weekdayKey(date) {
  return WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()];
}

export function addDaysToDate(date, days) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// The Monday of the week that contains the date.
export function startOfWeek(date) {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  return addDaysToDate(date, -((day + 6) % 7));
}

export const minutesOf = (time) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

export const timeOf = (minutes) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
