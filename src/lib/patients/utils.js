/**
 * Small pure helpers for patients (no database inside, easy to test).
 */
const DAY_MS = 24 * 60 * 60 * 1000;
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const formatPatientNumber = (n) => `P-${String(n).padStart(6, "0")}`;

export const fullName = (patient) => [patient.firstName, patient.lastName].filter(Boolean).join(" ");

// Age as text: "34 yrs", "8 mo" or "12 days". Dates are compared in UTC.
export function formatAge(dateOfBirth, now = new Date()) {
  if (!dateOfBirth) return "-";
  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime()) || dob > now) return "-";

  const monthsTotal =
    (now.getUTCFullYear() - dob.getUTCFullYear()) * 12 +
    (now.getUTCMonth() - dob.getUTCMonth()) -
    (now.getUTCDate() < dob.getUTCDate() ? 1 : 0);

  const years = Math.floor(monthsTotal / 12);
  if (years >= 1) return `${years} yr${years === 1 ? "" : "s"}`;
  if (monthsTotal >= 1) return `${monthsTotal} mo`;
  const days = Math.floor((now.getTime() - dob.getTime()) / DAY_MS);
  return `${days} day${days === 1 ? "" : "s"}`;
}

/**
 * Builds the database filter for the patient search box.
 * Every word typed must match the first name, last name, patient number,
 * or (for 3+ digits) the phone number. "john 98" finds John with a phone containing 98.
 */
export function buildSearchFilter(query) {
  const tokens = String(query || "").trim().split(/\s+/).filter(Boolean).slice(0, 5);
  if (tokens.length === 0) return {};

  return {
    $and: tokens.map((token) => {
      const rx = new RegExp(escapeRegex(token.slice(0, 40)), "i");
      const or = [{ firstName: rx }, { lastName: rx }, { patientNumber: rx }];
      const digits = token.replace(/\D/g, "");
      if (digits.length >= 3) or.push({ phoneKey: new RegExp(escapeRegex(digits)) });
      return { $or: or };
    }),
  };
}
