/**
 * Vital signs. (Pure functions, easy to test.)
 * Every value is optional. A value that is typed must be a believable number: the limits below
 * only catch typing mistakes (for example 370 instead of 37.0); they are not medical advice.
 */
export const VITAL_FIELDS = [
  { key: "temperatureC", label: "Temperature", unit: "°C", min: 30, max: 45, step: "0.1" },
  { key: "pulse", label: "Pulse", unit: "per min", min: 20, max: 300, integer: true },
  { key: "bpSystolic", label: "BP upper (systolic)", unit: "mmHg", min: 40, max: 300, integer: true },
  { key: "bpDiastolic", label: "BP lower (diastolic)", unit: "mmHg", min: 20, max: 200, integer: true },
  { key: "respiratoryRate", label: "Breathing rate", unit: "per min", min: 4, max: 80, integer: true },
  { key: "spo2", label: "Oxygen (SpO2)", unit: "%", min: 50, max: 100, integer: true },
  { key: "weightKg", label: "Weight", unit: "kg", min: 0.3, max: 500, step: "0.1" },
  { key: "heightCm", label: "Height", unit: "cm", min: 20, max: 260, step: "0.1" },
];

// Body mass index, one decimal. Returns null if weight or height is missing.
export function calcBmi(weightKg, heightCm) {
  if (!weightKg || !heightCm) return null;
  const metres = heightCm / 100;
  return Math.round((weightKg / (metres * metres)) * 10) / 10;
}

// Checks the vitals form. Returns { value } or { error }.
export function parseVitals(raw) {
  const body = raw && typeof raw === "object" ? raw : {};
  const value = {};

  for (const field of VITAL_FIELDS) {
    const input = body[field.key];
    if (input === undefined || input === null || String(input).trim() === "") { value[field.key] = null; continue; }
    const n = Number(input);
    if (!Number.isFinite(n) || n < field.min || n > field.max || (field.integer && !Number.isInteger(n))) {
      const whole = field.integer ? " whole" : "";
      return { error: `${field.label} must be a${whole} number from ${field.min} to ${field.max} ${field.unit}.` };
    }
    value[field.key] = field.integer ? n : Math.round(n * 10) / 10;
  }

  if (value.bpSystolic !== null && value.bpDiastolic !== null && value.bpSystolic <= value.bpDiastolic) {
    return { error: "The upper blood pressure must be higher than the lower one." };
  }
  if ((value.bpSystolic === null) !== (value.bpDiastolic === null)) {
    return { error: "Enter both blood pressure numbers, or leave both empty." };
  }

  value.bmi = calcBmi(value.weightKg, value.heightCm);
  value.notes = String(body.notes ?? "").replace(/\r\n/g, "\n").trim().slice(0, 300);
  return { value };
}

// True when at least one vital sign was recorded.
export function hasVitals(vitals) {
  return Boolean(vitals) && VITAL_FIELDS.some((f) => vitals[f.key] !== null && vitals[f.key] !== undefined);
}
