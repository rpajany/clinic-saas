/**
 * Quick helper: run "npm run check:env" to see if your .env is ready.
 * It reads .env / .env.local (if present) and reports missing values.
 */
import fs from "node:fs";

// Very small .env reader (no extra package needed).
function loadFile(name) {
  if (!fs.existsSync(name)) return;
  for (const line of fs.readFileSync(name, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match || line.trim().startsWith("#")) continue;
    const value = match[2].replace(/^["']|["']$/g, "");
    if (process.env[match[1]] === undefined) process.env[match[1]] = value;
  }
}
loadFile(".env.local");
loadFile(".env");

const required = ["MONGODB_URI", "MONGODB_DB_NAME", "JWT_SECRET"];
let problems = 0;

for (const key of required) {
  if (!process.env[key]) {
    console.log(`✗ ${key} is missing`);
    problems++;
  } else {
    console.log(`✓ ${key} is set`);
  }
}

const secret = process.env.JWT_SECRET || "";
if (secret && (secret.length < 32 || secret.startsWith("change-this"))) {
  console.log("✗ JWT_SECRET is too short or still the example value (use 32+ random characters)");
  problems++;
}

const mode = process.env.DEPLOYMENT_MODE || "cloud";
if (!["cloud", "local"].includes(mode)) {
  console.log('✗ DEPLOYMENT_MODE must be "cloud" or "local"');
  problems++;
}

console.log(problems ? `\n${problems} problem(s) found.` : "\nEnvironment looks good.");
process.exit(problems ? 1 : 0);
