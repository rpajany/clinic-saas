import { randomInt } from "node:crypto";

// Letters and digits that are easy to read aloud (no 0/O, 1/l/I).
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz";
const DIGITS = "23456789";

/**
 * Makes a random temporary password such as "Kd7mQ4xTz9Wn" (12 characters).
 * It always has letters and digits, so it passes the password rules.
 * The user must change it the first time they sign in.
 */
export function generateTempPassword(length = 12) {
  const chars = [];
  for (let i = 0; i < 3; i++) chars.push(DIGITS[randomInt(DIGITS.length)]);
  for (let i = 3; i < length; i++) chars.push(LETTERS[randomInt(LETTERS.length)]);
  // Shuffle so the digits are not always at the front.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}
