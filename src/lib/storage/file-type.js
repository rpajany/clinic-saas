import { randomUUID } from "node:crypto";

/**
 * Upload safety. We never trust the file name or the type the browser reports.
 * We look at the first bytes of the file to find out what it really is.
 */
const MIME = {
  pdf: "application/pdf",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  doc: "application/msword",
};
const EXT = { pdf: "pdf", jpeg: "jpg", png: "png", webp: "webp", docx: "docx", doc: "doc" };

// Types the browser may show directly in the page. Everything else is download-only.
export const INLINE_TYPES = new Set([MIME.pdf, MIME.jpeg, MIME.png, MIME.webp]);

function sniff(buf) {
  if (buf.length < 12) return null;
  if (buf.subarray(0, 5).toString("latin1") === "%PDF-") return "pdf";
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.subarray(0, 4).toString("latin1") === "RIFF" && buf.subarray(8, 12).toString("latin1") === "WEBP") return "webp";
  if (buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04) return "zip"; // .docx is a zip
  if (buf.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]))) return "ole"; // old .doc
  return null;
}

// Cleans a file name: no folders, no control or special characters, at most 120 characters.
export function safeFileName(name) {
  const base = String(name || "").split(/[\\/]/).pop() || "";
  const cleaned = base.replace(/[\u0000-\u001f\u007f<>:"|?*]/g, "").trim().slice(0, 120);
  return cleaned || "file";
}

/**
 * Decides if an upload is allowed.
 * Returns { contentType, ext } or { error }.
 */
export function resolveUpload(fileName, buffer) {
  const kind = sniff(buffer);
  const lower = String(fileName || "").toLowerCase();
  let resolved = null;

  if (kind === "pdf" || kind === "jpeg" || kind === "png" || kind === "webp") resolved = kind;
  else if (kind === "zip" && lower.endsWith(".docx")) resolved = "docx";
  else if (kind === "ole" && lower.endsWith(".doc")) resolved = "doc";

  if (!resolved) return { error: "This file type is not allowed. Upload a PDF, JPG, PNG, WebP, DOC or DOCX file." };
  return { contentType: MIME[resolved], ext: EXT[resolved] };
}

// Where a file is stored: <clinicId>/<patientId>/<random>.<ext>. The random part cannot be guessed.
export function buildStorageKey(clinicId, patientId, ext) {
  return `${clinicId}/${patientId}/${randomUUID()}.${ext}`;
}

// Only keys that look exactly like the ones we make are accepted (blocks "../" tricks).
export function isSafeKey(key) {
  return /^[a-f0-9]{24}\/[a-f0-9]{24}\/[a-f0-9-]{36}\.[a-z]{2,5}$/.test(String(key));
}
