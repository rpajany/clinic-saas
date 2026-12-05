// Small input checks used by the API routes. Always validate on the server.

export const cleanText = (value, max = 120) =>
  String(value ?? "").trim().replace(/\s+/g, " ").slice(0, max);

export const normalizeEmail = (value) => String(value ?? "").trim().toLowerCase();

export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254;

// Returns a message if the password is not acceptable, otherwise null.
export function passwordProblem(password) {
  if (password.length < 8) return "Password must be at least 8 characters.";
  if (password.length > 128) return "Password must be 128 characters or fewer.";
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return "Password must include at least one letter and one number.";
  }
  return null;
}

// "Sunrise Family Clinic" -> "sunrise-family-clinic"
export function slugify(text) {
  const slug = String(text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
  return slug || "clinic";
}

// A MongoDB id is exactly 24 hexadecimal characters.
export const isObjectId = (value) => /^[a-f0-9]{24}$/i.test(String(value ?? ""));
