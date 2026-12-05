import { cleanText } from "@/lib/validators";
import { isDateString } from "@/lib/doctors/input";
import { DIAGNOSIS_KINDS, MAX_DIAGNOSES } from "@/config/consultation-options";

/**
 * Checks the written parts of a consultation. Returns { value } or { error }. (Pure.)
 * Vitals and template answers have their own checks (vitals.js, templates.js).
 */
const multiline = (value, max) => String(value ?? "").replace(/\r\n/g, "\n").trim().slice(0, max);
const KINDS = DIAGNOSIS_KINDS.map((k) => k.value);

export function parseConsultationInput(body) {
  // Diagnoses: blank rows are ignored.
  const rows = Array.isArray(body.diagnoses) ? body.diagnoses : [];
  const diagnoses = [];
  for (const row of rows) {
    const name = cleanText(row?.name, 120);
    const code = String(row?.code ?? "").trim().toUpperCase();
    if (!name && !code) continue;
    if (name.length < 2) return { error: "Enter the name of each diagnosis." };
    if (code && !/^[A-Z0-9.\-]{1,12}$/.test(code)) return { error: `The code "${code}" is not valid. Use letters, numbers, dots and dashes (up to 12).` };
    diagnoses.push({ name, code, kind: KINDS.includes(row?.kind) ? row.kind : "primary" });
  }
  if (diagnoses.length > MAX_DIAGNOSES) return { error: `You can list up to ${MAX_DIAGNOSES} diagnoses.` };

  const followUpDate = String(body.followUpDate ?? "").trim();
  if (followUpDate && !isDateString(followUpDate)) return { error: "Enter a valid follow-up date." };

  return {
    value: {
      complaint: multiline(body.complaint, 1000),
      historyOfIllness: multiline(body.historyOfIllness, 2000),
      examination: multiline(body.examination, 2000),
      diagnoses,
      plan: multiline(body.plan, 2000),
      advice: multiline(body.advice, 1000),
      followUpDate,
      followUpNote: cleanText(body.followUpNote, 300),
    },
  };
}

// A note added after the record was finalized.
export function parseAddendum(body) {
  const text = multiline(body.text, 1000);
  if (text.length < 3) return { error: "Write the note you want to add." };
  return { value: { text } };
}
