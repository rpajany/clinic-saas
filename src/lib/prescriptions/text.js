import { DURATION_UNITS, FREQUENCIES, MEDICINE_FORMS, TIMINGS } from "@/config/prescription-options";

/**
 * Words and dates for the printed prescription. (Pure functions, easy to test.)
 */
const label = (list, value, field = "label") => list.find((x) => x.value === value)?.[field] || "";

export const formLabel = (item) => label(MEDICINE_FORMS, item.form);
export const timingLabel = (item) => label(TIMINGS, item.timing);

// "Twice a day", or what the doctor wrote for "Other".
export function frequencyLabel(item) {
  if (item.frequency === "custom" || !item.frequency) return item.frequencyText || "";
  return label(FREQUENCIES, item.frequency, "short");
}

// "5 days", "1 week", "Ongoing", or "" when no duration was given.
export function durationText(item) {
  if (item.durationUnit === "ongoing") return "Ongoing";
  if (!item.durationValue || !item.durationUnit) return "";
  const unit = label(DURATION_UNITS, item.durationUnit);
  return `${item.durationValue} ${item.durationValue === 1 ? unit.replace(/s$/, "") : unit}`;
}

// Everything the table needs for one medicine.
export function itemParts(item) {
  return {
    name: [item.name, item.strength].filter(Boolean).join(" "),
    form: formLabel(item),
    dose: item.dose || "",
    frequency: frequencyLabel(item),
    duration: durationText(item),
    instructions: [timingLabel(item), item.instructions].filter(Boolean).join(". "),
  };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-12-05" -> "05 Dec 2026"
export function formatDateShort(date) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date || ""));
  return m ? `${m[3]} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : "";
}

// Characters the PDF's built-in font cannot draw are replaced so the document never fails.
const REPLACEMENTS = { "≥": ">=", "≤": "<=", "→": "->", "←": "<-", "₹": "Rs ", "×": "x", "−": "-", "“": '"', "”": '"', "‘": "'", "’": "'", "…": "..." };

/**
 * Makes text safe for the PDF font. charset is the set of character codes the font can draw.
 * Accents are kept when the font has them; otherwise the plain letter is used; anything else becomes "?".
 * (The on-screen print page has no such limit and shows every script.)
 */
export function safeText(text, charset) {
  let out = "";
  for (const ch of String(text ?? "").normalize("NFC")) {
    const code = ch.codePointAt(0);
    if (code === 9 || code === 10 || code === 13) { out += " "; continue; }
    if (charset.has(code)) { out += ch; continue; }
    if (REPLACEMENTS[ch]) { out += REPLACEMENTS[ch]; continue; }
    const plain = ch.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
    out += plain && [...plain].every((c) => charset.has(c.codePointAt(0))) ? plain : "?";
  }
  return out;
}

// True if the text has characters the PDF font cannot draw (so the screen should warn).
export function needsFallback(text, charset) {
  return safeText(text, charset) !== String(text ?? "").normalize("NFC").replace(/[\t\r\n]/g, " ");
}
