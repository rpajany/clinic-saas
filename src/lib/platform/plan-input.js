/**
 * Checks and cleans the data sent from the plan form.
 * Returns { value } when everything is fine, or { error: "message" }.
 * (Pure function, so it is easy to test.)
 */
function toNumber(raw, { min = 0, max = 1e9, integer = false } = {}) {
  if (raw === "" || raw === null || raw === undefined) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  if (integer && !Number.isInteger(n)) return null;
  return n;
}

export function parsePlanInput(body, { creating = false } = {}) {
  const out = {};

  const name = String(body.name ?? "").trim().replace(/\s+/g, " ").slice(0, 60);
  if (name.length < 2) return { error: "Enter the plan name." };
  out.name = name;

  if (creating) {
    const code = String(body.code ?? "").trim().toLowerCase();
    if (!/^[a-z0-9-]{2,30}$/.test(code)) {
      return { error: "Plan code must be 2 to 30 letters, numbers or dashes." };
    }
    out.code = code;
  }

  out.description = String(body.description ?? "").trim().slice(0, 300);

  const currency = String(body.currency || "INR").trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) return { error: "Currency must be a 3-letter code such as INR or AED." };
  out.currency = currency;

  const priceMonthly = toNumber(body.priceMonthly, { max: 1e7 });
  const priceYearly = toNumber(body.priceYearly, { max: 1e8 });
  if (priceMonthly === null) return { error: "Enter a monthly price (0 or more)." };
  if (priceYearly === null) return { error: "Enter a yearly price (0 or more)." };
  out.priceMonthly = priceMonthly;
  out.priceYearly = priceYearly;

  const maxBranches = toNumber(body.maxBranches, { min: 1, max: 1000, integer: true });
  const maxUsers = toNumber(body.maxUsers, { min: 1, max: 100000, integer: true });
  if (maxBranches === null) return { error: "Branch limit must be a whole number from 1 to 1000." };
  if (maxUsers === null) return { error: "User limit must be a whole number from 1 to 100000." };
  out.limits = { maxBranches, maxUsers };

  const days = toNumber(body.defaultDurationDays, { min: 1, max: 3650, integer: true });
  if (days === null) return { error: "Default duration must be a whole number of days (1 to 3650)." };
  out.defaultDurationDays = days;

  const sortOrder = body.sortOrder === "" || body.sortOrder === undefined ? 0 : toNumber(body.sortOrder, { min: 0, max: 1000, integer: true });
  if (sortOrder === null) return { error: "Sort order must be a whole number from 0 to 1000." };
  out.sortOrder = sortOrder;

  const lines = Array.isArray(body.features) ? body.features : String(body.features ?? "").split(/\r?\n/);
  out.features = lines.map((l) => String(l).trim().slice(0, 100)).filter(Boolean).slice(0, 20);

  out.isActive = typeof body.isActive === "boolean" ? body.isActive : true;

  return { value: out };
}
