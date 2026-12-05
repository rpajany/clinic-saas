import { cleanText } from "@/lib/validators";
import { DURATION_LIMITS, DURATION_UNITS, FREQUENCIES, MAX_ITEMS, MEDICINE_FORMS, TIMINGS } from "@/config/prescription-options";

/**
 * Checks the prescription form. Returns { value: { items, notes } } or { error }. (Pure.)
 * Blank rows are ignored. A medicine needs a name and a frequency.
 */
const has = (list, v) => list.some((x) => x.value === v);

export function parsePrescriptionInput(body) {
  const rows = Array.isArray(body.items) ? body.items : [];
  if (rows.length > MAX_ITEMS) return { error: `A prescription can list up to ${MAX_ITEMS} medicines.` };

  const items = [];
  for (const row of rows) {
    const name = cleanText(row?.name, 120);
    const strength = cleanText(row?.strength, 40);
    const dose = cleanText(row?.dose, 40);
    const frequencyText = cleanText(row?.frequencyText, 40);
    const instructions = cleanText(row?.instructions, 200);

    // A row with nothing typed in the text boxes is an empty row.
    if (!name && !strength && !dose && !frequencyText && !instructions) continue;
    if (name.length < 2) return { error: "Enter the name of each medicine." };

    const frequency = has(FREQUENCIES, row?.frequency) ? row.frequency : "";
    if (frequency === "custom" && !frequencyText) return { error: `Write how often to take ${name}.` };
    if (!frequency && !frequencyText) return { error: `Choose how often to take ${name}.` };

    // Duration: a number with a unit, "ongoing", or nothing.
    const unit = has(DURATION_UNITS, row?.durationUnit) ? row.durationUnit : "";
    const rawValue = row?.durationValue;
    const hasValue = rawValue !== undefined && rawValue !== null && String(rawValue).trim() !== "";
    let durationValue = null;
    if (unit === "ongoing") {
      durationValue = null;
    } else if (hasValue) {
      const n = Number(rawValue);
      if (!unit) return { error: `Choose days, weeks or months for ${name}.` };
      if (!Number.isInteger(n) || n < 1 || n > DURATION_LIMITS[unit]) {
        return { error: `For ${name}, the number of ${unit} must be a whole number from 1 to ${DURATION_LIMITS[unit]}.` };
      }
      durationValue = n;
    } else if (unit) {
      return { error: `Enter how many ${unit} to take ${name}.` };
    }

    items.push({
      name, strength,
      form: has(MEDICINE_FORMS, row?.form) ? row.form : "",
      dose, frequency: frequency || "custom", frequencyText: frequency === "custom" || !frequency ? frequencyText : "",
      durationValue, durationUnit: unit || null,
      timing: has(TIMINGS, row?.timing) ? row.timing : "",
      instructions,
    });
  }

  return { value: { items, notes: String(body.notes ?? "").replace(/\r\n/g, "\n").trim().slice(0, 500) } };
}

// A prescription needs at least one medicine before it can be issued. Returns a message or null.
export function issueProblem(items) {
  return Array.isArray(items) && items.length > 0 ? null : "Add at least one medicine before issuing the prescription.";
}

export function parseCancelReason(body) {
  const reason = cleanText(body.reason, 200);
  return reason.length >= 3 ? { value: { reason } } : { error: "Write the reason for cancelling." };
}
