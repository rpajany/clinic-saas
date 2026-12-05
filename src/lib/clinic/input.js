import { cleanText, isEmail } from "@/lib/validators";

/**
 * Checks and cleans data sent from the clinic profile, settings and branch forms.
 * Each function returns { value } when fine, or { error: "message" }.
 * (Pure functions, so they are easy to test.)
 */
const PHONE_PATTERN = /^[+()\d\s-]{6,20}$/;
export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
export const DAY_ORDER = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

export function isValidTimezone(zone) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return typeof zone === "string" && zone.length > 0;
  } catch {
    return false;
  }
}

// Reads the six address fields from a form object.
export function parseAddress(source = {}) {
  const a = source && typeof source === "object" ? source : {};
  return {
    line1: cleanText(a.line1, 120),
    line2: cleanText(a.line2, 120),
    city: cleanText(a.city, 60),
    state: cleanText(a.state, 60),
    postalCode: cleanText(a.postalCode, 12),
    country: cleanText(a.country, 60),
  };
}

// Optional phone: empty is fine, otherwise it must look like a phone number.
export function checkPhone(phone) {
  if (phone && !PHONE_PATTERN.test(phone)) return "Enter a valid phone number (digits, spaces, + - and brackets only).";
  return null;
}

export function parseProfileInput(body) {
  const name = cleanText(body.name, 120);
  if (name.length < 2) return { error: "Enter the clinic name." };

  const email = String(body.email ?? "").trim().toLowerCase();
  if (email && !isEmail(email)) return { error: "Enter a valid email address." };

  const phone = cleanText(body.phone, 20);
  const phoneProblem = checkPhone(phone);
  if (phoneProblem) return { error: phoneProblem };

  let website = cleanText(body.website, 200);
  if (website) {
    try {
      const url = new URL(website);
      if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("protocol");
    } catch {
      return { error: "Website must be a full address starting with http:// or https://." };
    }
  }

  return {
    value: {
      name,
      email,
      phone,
      website,
      registrationNumber: cleanText(body.registrationNumber, 40),
      taxNumber: cleanText(body.taxNumber, 40),
      address: parseAddress(body.address),
    },
  };
}

export function parseSettingsInput(body) {
  const timezone = String(body.timezone ?? "").trim();
  if (!isValidTimezone(timezone)) return { error: "Choose a valid time zone." };

  const currency = String(body.currency ?? "").trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) return { error: "Currency must be a 3-letter code such as INR or AED." };

  const days = Array.isArray(body.workingDays) ? body.workingDays : [];
  const workingDays = DAY_ORDER.filter((d) => days.includes(d));
  if (workingDays.length === 0) return { error: "Choose at least one working day." };

  const openTime = String(body.openTime ?? "");
  const closeTime = String(body.closeTime ?? "");
  if (!TIME_PATTERN.test(openTime) || !TIME_PATTERN.test(closeTime)) return { error: "Enter opening and closing times like 09:00." };
  if (closeTime <= openTime) return { error: "Closing time must be after opening time." };

  const slotMinutes = Number(body.slotMinutes);
  if (!Number.isInteger(slotMinutes) || slotMinutes < 5 || slotMinutes > 120) {
    return { error: "Appointment slot must be a whole number of minutes from 5 to 120." };
  }

  const invoicePrefix = String(body.invoicePrefix ?? "").trim().toUpperCase() || "INV";
  if (!/^[A-Z0-9]{1,8}$/.test(invoicePrefix)) return { error: "Invoice prefix can have up to 8 letters or numbers." };

  const taxPercent = body.taxPercent === "" || body.taxPercent === undefined ? 0 : Number(body.taxPercent);
  if (!Number.isFinite(taxPercent) || taxPercent < 0 || taxPercent > 100) return { error: "Tax must be between 0 and 100 percent." };

  // Reminders (sent from V13). Off unless switched on.
  const reminderEnabled = body.reminderEnabled === true;
  const hoursRaw = body.reminderHoursBefore === "" || body.reminderHoursBefore === undefined ? 24 : Number(body.reminderHoursBefore);
  if (!Number.isInteger(hoursRaw) || hoursRaw < 1 || hoursRaw > 168) {
    return { error: "Send reminders between 1 and 168 hours before the appointment." };
  }
  const reminderChannel = ["sms", "whatsapp", "both"].includes(body.reminderChannel) ? body.reminderChannel : "sms";

  return {
    value: {
      timezone, currency, workingDays, openTime, closeTime, slotMinutes, invoicePrefix,
      taxPercent: Math.round(taxPercent * 100) / 100,
      reminderEnabled, reminderHoursBefore: hoursRaw, reminderChannel,
      printPaper: ["a4", "a5"].includes(body.printPaper) ? body.printPaper : "a4",
      printHeader: ["full", "blank"].includes(body.printHeader) ? body.printHeader : "full",
      prescriptionFooter: cleanText(body.prescriptionFooter, 200),
    },
  };
}

// code is optional: blank means "generate one" when creating, or "keep the old one" when editing.
export function parseBranchInput(body) {
  const name = cleanText(body.name, 80);
  if (name.length < 2) return { error: "Enter the branch name." };

  const code = String(body.code ?? "").trim().toUpperCase();
  if (code && !/^[A-Z0-9-]{2,12}$/.test(code)) return { error: "Branch code must be 2 to 12 letters, numbers or dashes." };

  const email = String(body.email ?? "").trim().toLowerCase();
  if (email && !isEmail(email)) return { error: "Enter a valid branch email address." };

  const phone = cleanText(body.phone, 20);
  const phoneProblem = checkPhone(phone);
  if (phoneProblem) return { error: phoneProblem };

  return { value: { name, code, email, phone, address: parseAddress(body.address) } };
}
