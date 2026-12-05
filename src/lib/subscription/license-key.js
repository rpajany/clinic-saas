import { randomInt } from "node:crypto";

// Letters and numbers that are easy to read aloud (no 0/O, 1/I).
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

// Example: CMS-7K3QX-M9PTA-2WBNE-H84RC  (20 random characters, cryptographically random)
export function generateLicenseKey() {
  const group = () => Array.from({ length: 5 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  return `CMS-${group()}-${group()}-${group()}-${group()}`;
}

export const LICENSE_KEY_PATTERN = /^CMS(-[A-HJ-NP-Z2-9]{5}){4}$/;
