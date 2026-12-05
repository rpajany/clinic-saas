import { cleanText, isEmail } from "@/lib/validators";
import { parseAddress, checkPhone } from "@/lib/clinic/input";
import { GENDERS, BLOOD_GROUPS } from "@/config/patient-options";

/**
 * Checks and cleans data from the patient forms.
 * Each function returns { value } when fine, or { error: "message" }. (Pure, easy to test.)
 */

// Last 10 digits of a phone number, used to spot duplicates. Too-short numbers give "".
export function phoneKey(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.length >= 6 ? digits.slice(-10) : "";
}

// Keeps line breaks (cleanText would flatten them).
const multiline = (value, max) => String(value ?? "").replace(/\r\n/g, "\n").trim().slice(0, max);

export function parsePatientInput(body, now = new Date()) {
  const firstName = cleanText(body.firstName, 60);
  if (!firstName) return { error: "Enter the patient's first name." };
  const lastName = cleanText(body.lastName, 60);

  const gender = GENDERS.some((g) => g.value === body.gender) ? body.gender : "unknown";

  // Date of birth, OR just an age (then the date is estimated).
  let dateOfBirth = null;
  let dobEstimated = false;
  const dobText = String(body.dateOfBirth ?? "").trim();
  if (dobText) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dobText)) return { error: "Enter a valid date of birth." };
    const d = new Date(`${dobText}T00:00:00Z`);
    if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== dobText) return { error: "Enter a valid date of birth." };
    if (d > now) return { error: "Date of birth cannot be in the future." };
    if (d.getUTCFullYear() < 1900) return { error: "Date of birth is too far in the past." };
    dateOfBirth = d;
  } else if (body.ageYears !== undefined && body.ageYears !== null && String(body.ageYears).trim() !== "") {
    const age = Number(body.ageYears);
    if (!Number.isInteger(age) || age < 0 || age > 130) return { error: "Age must be a whole number from 0 to 130." };
    dateOfBirth = new Date(Date.UTC(now.getUTCFullYear() - age, 0, 1));
    dobEstimated = true;
  }

  const phone = cleanText(body.phone, 20);
  const phoneProblem = checkPhone(phone);
  if (phoneProblem) return { error: phoneProblem };

  const email = String(body.email ?? "").trim().toLowerCase();
  if (email && !isEmail(email)) return { error: "Enter a valid email address." };

  const bloodGroup = BLOOD_GROUPS.includes(body.bloodGroup) ? body.bloodGroup : "";

  const ec = body.emergencyContact && typeof body.emergencyContact === "object" ? body.emergencyContact : {};
  const emergencyContact = { name: cleanText(ec.name, 80), phone: cleanText(ec.phone, 20), relation: cleanText(ec.relation, 40) };
  const ecProblem = checkPhone(emergencyContact.phone);
  if (ecProblem) return { error: `Emergency contact: ${ecProblem}` };

  return {
    value: {
      firstName, lastName, gender, dateOfBirth, dobEstimated,
      phone, phoneKey: phoneKey(phone), email, bloodGroup,
      address: parseAddress(body.address),
      emergencyContact,
      notes: multiline(body.notes, 500),
    },
  };
}

// A list typed one item per line (or sent as an array): trimmed, no blanks, no repeats, max 20 items.
function toList(value) {
  const lines = Array.isArray(value) ? value : String(value ?? "").split(/\r?\n/);
  const seen = new Set();
  const out = [];
  for (const line of lines) {
    const item = cleanText(line, 60);
    const key = item.toLowerCase();
    if (item && !seen.has(key)) { seen.add(key); out.push(item); }
  }
  return out.slice(0, 20);
}

export function parseMedicalHistoryInput(body) {
  return {
    value: {
      allergies: toList(body.allergies),
      chronicConditions: toList(body.chronicConditions),
      currentMedications: multiline(body.currentMedications, 1000),
      pastSurgeries: multiline(body.pastSurgeries, 1000),
      familyHistory: multiline(body.familyHistory, 1000),
      notes: multiline(body.notes, 1000),
    },
  };
}
