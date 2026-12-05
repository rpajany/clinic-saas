import { env } from "@/config/env";

// Choices shown in the clinic Settings screen.
export const WEEK_DAYS = [
  { key: "mon", label: "Monday" },
  { key: "tue", label: "Tuesday" },
  { key: "wed", label: "Wednesday" },
  { key: "thu", label: "Thursday" },
  { key: "fri", label: "Friday" },
  { key: "sat", label: "Saturday" },
  { key: "sun", label: "Sunday" },
];

// Common currencies. Any 3-letter code is accepted by the server.
export const CURRENCIES = [
  "INR", "AED", "USD", "EUR", "GBP", "SAR", "QAR", "KWD", "OMR", "BHD",
  "SGD", "MYR", "LKR", "NPR", "BDT", "PKR", "AUD", "CAD",
];

// Settings a clinic starts with. Later versions read these:
//  slotMinutes -> appointment slots (V7), invoicePrefix/taxPercent -> billing (V10).
export function defaultClinicSettings() {
  return {
    timezone: env.defaultTimezone,
    currency: env.defaultCurrency,
    workingDays: ["mon", "tue", "wed", "thu", "fri", "sat"],
    openTime: "09:00",
    closeTime: "18:00",
    slotMinutes: 15,
    invoicePrefix: "INV",
    taxPercent: 0,
    // Appointment reminders. V7 stores the settings and the time each reminder is due;
    // sending by SMS / WhatsApp is built in V13.
    reminderEnabled: false,
    reminderHoursBefore: 24,
    reminderChannel: "sms",
    // Printed prescriptions (V9).
    printPaper: "a4",          // "a4" or "a5"
    printHeader: "full",       // "full" = clinic details on top, "blank" = empty space for letterhead paper
    prescriptionFooter: "",
  };
}

// Settings saved on a clinic, filled in with defaults for anything missing
// (clinics created before V4 have no saved settings yet).
export function mergeSettings(stored) {
  return { ...defaultClinicSettings(), ...(stored || {}) };
}

// List of time zones for the Settings dropdown.
export function getTimezones(extra) {
  let zones;
  try {
    zones = Intl.supportedValuesOf("timeZone");
  } catch {
    zones = ["Asia/Kolkata", "Asia/Dubai", "Asia/Riyadh", "Europe/London", "America/New_York"];
  }
  const set = new Set(zones);
  // Some Node versions only list the old names for these zones. Show the modern names instead.
  set.delete("Asia/Calcutta");
  set.add("Asia/Kolkata");
  set.delete("Asia/Katmandu");
  set.add("Asia/Kathmandu");
  set.add("UTC");
  if (extra) set.add(extra);
  return [...set].sort();
}
