// Display helpers for dates and money. Dates are shown in UTC so the server and browser agree.
export function formatDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
}

export function formatMoney(amount, currency = "INR") {
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 2 }).format(amount || 0);
  } catch {
    return `${currency} ${amount ?? 0}`;
  }
}

// "2026-12-05" -> "Saturday, 5 Dec 2026" (a plain calendar date, no time zone shifting).
export function formatLongDate(dateString) {
  if (!dateString) return "-";
  return new Date(`${dateString}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "long", day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });
}

// An exact moment shown in a given time zone, e.g. "05 Dec 2026, 09:30".
export function formatDateTime(value, timeZone = "UTC") {
  if (!value) return "-";
  return new Date(value).toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false, timeZone,
  });
}
