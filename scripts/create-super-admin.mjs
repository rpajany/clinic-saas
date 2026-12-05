/**
 * Creates the first Super Admin (platform owner).
 * Run:  npm run seed:super-admin
 * Reads MONGODB_URI, MONGODB_DB_NAME, SUPER_ADMIN_NAME, SUPER_ADMIN_EMAIL,
 * SUPER_ADMIN_PASSWORD from .env. Safe to run twice (it will not duplicate).
 */
import fs from "node:fs";
import mongoose from "mongoose";
import { hashPassword } from "../src/lib/auth/password.mjs";

// Tiny .env reader (values already set in the environment win).
for (const file of [".env.local", ".env"]) {
  if (!fs.existsSync(file)) continue;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m || line.trim().startsWith("#")) continue;
    if (process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB_NAME || "clinic_management";
const name = process.env.SUPER_ADMIN_NAME || "Platform Admin";
const email = (process.env.SUPER_ADMIN_EMAIL || "").trim().toLowerCase();
const password = process.env.SUPER_ADMIN_PASSWORD || "";

function stop(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}

if (!uri) stop("MONGODB_URI is not set.");
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) stop("SUPER_ADMIN_EMAIL is missing or not a valid email.");
if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
  stop("SUPER_ADMIN_PASSWORD needs 8+ characters with at least one letter and one number.");
}
if (password.startsWith("change-this")) stop("Please change SUPER_ADMIN_PASSWORD from the example value.");

await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 8000 });
const users = mongoose.connection.collection("users");

if (await users.findOne({ email })) {
  console.log(`✓ A user with ${email} already exists. Nothing changed.`);
} else {
  const now = new Date();
  await users.insertOne({
    name,
    email,
    passwordHash: await hashPassword(password),
    role: "super_admin",
    branchIds: [],
    isActive: true,
    createdAt: now,
    updatedAt: now,
    __v: 0,
  });
  console.log(`✓ Super Admin created: ${email}`);
}

await mongoose.disconnect();
