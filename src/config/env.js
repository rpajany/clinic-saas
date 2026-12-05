/**
 * Central place to read environment variables.
 *
 * Why? Instead of writing process.env.SOMETHING all over the code,
 * we read everything here once. If a name changes, we fix it in one file.
 *
 * All values come from the .env file (or your hosting provider's settings).
 */

// Reads a variable and throws a clear error if it is missing.
export function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable: ${name}. Check your .env file.`);
  }
  return value;
}

// Turns "7d", "12h", "30m" or "60s" into seconds (used for the login cookie lifetime).
function durationToSeconds(text, fallbackSeconds) {
  const match = String(text || "").trim().match(/^(\d+)\s*([smhd])$/i);
  if (!match) return fallbackSeconds;
  const unit = { s: 1, m: 60, h: 3600, d: 86400 }[match[2].toLowerCase()];
  return Number(match[1]) * unit;
}

// Getters are used so values are read when needed (not frozen at import time).
export const env = {
  get nodeEnv() {
    return process.env.NODE_ENV || "development";
  },
  get appName() {
    return process.env.APP_NAME || "Clinic Management SaaS";
  },
  get appUrl() {
    return process.env.APP_URL || "http://localhost:3000";
  },
  // "cloud" (hosted SaaS) or "local" (installed inside one clinic)
  get deploymentMode() {
    return process.env.DEPLOYMENT_MODE === "local" ? "local" : "cloud";
  },
  get mongoUri() {
    return process.env.MONGODB_URI || "";
  },
  get mongoDbName() {
    return process.env.MONGODB_DB_NAME || "clinic_management";
  },
  get jwtSecret() {
    return process.env.JWT_SECRET || "";
  },
  get jwtExpiresIn() {
    return process.env.JWT_EXPIRES_IN || "7d";
  },
  // How long the login cookie lives, in seconds (matches JWT_EXPIRES_IN).
  get sessionMaxAgeSeconds() {
    return durationToSeconds(process.env.JWT_EXPIRES_IN, 7 * 86400);
  },
  get authCookieName() {
    return process.env.AUTH_COOKIE_NAME || "clinic_session";
  },
  // Should the login cookie be "Secure" (HTTPS only)?
  // COOKIE_SECURE=true/false forces it; "auto" follows APP_URL.
  get cookieSecure() {
    const setting = (process.env.COOKIE_SECURE || "auto").toLowerCase();
    if (setting === "true") return true;
    if (setting === "false") return false;
    return (process.env.APP_URL || "").startsWith("https://");
  },
  // Name of the cookie that remembers which branch the user is working in.
  get branchCookieName() {
    return `${process.env.AUTH_COOKIE_NAME || "clinic_session"}_branch`;
  },
  // Defaults given to newly registered clinics (each clinic can change them in Settings).
  get defaultTimezone() {
    return process.env.DEFAULT_TIMEZONE || "Asia/Kolkata";
  },
  get defaultCurrency() {
    return (process.env.DEFAULT_CURRENCY || "INR").toUpperCase();
  },
  // --- File storage (patient documents) ---
  // "gridfs" keeps files inside MongoDB (works on any host, easy to back up).
  // "local" keeps files in a folder on the server's disk (STORAGE_LOCAL_DIR).
  get storageDriver() {
    return process.env.STORAGE_DRIVER === "local" ? "local" : "gridfs";
  },
  get storageLocalDir() {
    return process.env.STORAGE_LOCAL_DIR || "./storage";
  },
  // Biggest allowed upload, in bytes (STORAGE_MAX_MB, default 10).
  get storageMaxBytes() {
    const mb = Number(process.env.STORAGE_MAX_MB);
    return (Number.isFinite(mb) && mb > 0 ? mb : 10) * 1024 * 1024;
  },
};
