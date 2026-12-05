import { cleanText, isObjectId } from "@/lib/validators";
import { TIME_PATTERN } from "@/lib/clinic/input";
import { isValidDate } from "@/lib/appointments/time";

/**
 * Checks data from the appointment forms. Returns { value } or { error }. (Pure.)
 */
const multiline = (value, max) => String(value ?? "").replace(/\r\n/g, "\n").trim().slice(0, max);

function ids(body) {
  const patientId = String(body.patientId ?? "");
  const doctorId = String(body.doctorId ?? "");
  if (!isObjectId(patientId)) return { error: "Choose a patient." };
  if (!isObjectId(doctorId)) return { error: "Choose a doctor." };
  return { patientId, doctorId };
}

export function parseBookingInput(body) {
  const picked = ids(body);
  if (picked.error) return picked;

  const date = String(body.date ?? "");
  if (!isValidDate(date)) return { error: "Choose a valid date." };
  const startTime = String(body.startTime ?? "");
  if (!TIME_PATTERN.test(startTime)) return { error: "Choose a time slot." };

  return {
    value: { ...picked, date, startTime, reason: cleanText(body.reason, 200), notes: multiline(body.notes, 300) },
  };
}

export function parseWalkInInput(body) {
  const picked = ids(body);
  if (picked.error) return picked;
  return { value: { ...picked, reason: cleanText(body.reason, 200) } };
}

// Moving a booked appointment: a new date and time, and optionally a different doctor.
export function parseRescheduleInput(body) {
  const date = String(body.date ?? "");
  if (!isValidDate(date)) return { error: "Choose a valid date." };
  const startTime = String(body.startTime ?? "");
  if (!TIME_PATTERN.test(startTime)) return { error: "Choose a time slot." };

  let doctorId = null;
  if (body.doctorId !== undefined && body.doctorId !== null && body.doctorId !== "") {
    if (!isObjectId(String(body.doctorId))) return { error: "Choose a doctor." };
    doctorId = String(body.doctorId);
  }
  return { value: { date, startTime, doctorId } };
}

export function parseSlotsQuery(doctorId, date) {
  if (!isObjectId(String(doctorId ?? ""))) return { error: "Choose a doctor." };
  if (!isValidDate(String(date ?? ""))) return { error: "Choose a valid date." };
  return { value: { doctorId: String(doctorId), date: String(date) } };
}

export function parseCancelInput(body) {
  return { value: { reason: cleanText(body.reason, 200) } };
}
