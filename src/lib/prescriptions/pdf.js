import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";
import { formatDateShort, itemParts, safeText } from "@/lib/prescriptions/text";

/**
 * Builds the prescription PDF. (No database inside: data in, PDF bytes out.)
 *
 * The data is the SNAPSHOT saved when the prescription was issued (clinic, doctor and patient details as
 * they were that day), so a reprint is always identical to the original.
 *
 * The PDF uses the standard Helvetica font, which draws Latin letters (including accents). Other scripts
 * (Tamil, Arabic, ...) cannot be drawn by it and are replaced by "?". The print page in the browser has no
 * such limit, so it is the one to use for those names.
 */
export const PAPERS = { a4: [595.28, 841.89], a5: [419.53, 595.28] };

const INK = rgb(0.07, 0.16, 0.17);
const GRAY = rgb(0.38, 0.42, 0.42);
const LINE = rgb(0.8, 0.85, 0.85);
const RED = rgb(0.64, 0.16, 0.07);
const BRAND = rgb(0.04, 0.43, 0.41);
const SHADE = rgb(0.93, 0.95, 0.95);

/**
 * Cuts text into lines that fit a width. measure(text) gives the width of a piece of text.
 * Line breaks in the text are kept, and a word wider than the line is broken. (Pure.)
 */
export function wrapLines(text, measure, maxWidth) {
  const out = [];
  for (const paragraph of String(text ?? "").split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      let rest = word;
      while (measure(rest) > maxWidth && rest.length > 1) {
        let cut = rest.length - 1;
        while (cut > 1 && measure(rest.slice(0, cut)) > maxWidth) cut--;
        if (line) { out.push(line); line = ""; }
        out.push(rest.slice(0, cut));
        rest = rest.slice(cut);
      }
      const candidate = line ? `${line} ${rest}` : rest;
      if (measure(candidate) <= maxWidth) line = candidate;
      else { out.push(line); line = rest; }
    }
    out.push(line);
  }
  return out;
}

// Column widths of the medicine table (share of the page width).
const COLUMNS = [0.045, 0.3, 0.14, 0.17, 0.12, 0.225];
const HEAD = ["#", "Medicine", "Dose", "How often", "For", "Instructions"];

export async function buildPrescriptionPdf(rx, { paper } = {}) {
  const snap = rx.snapshot;
  const key = PAPERS[paper] ? paper : PAPERS[snap.print?.paper] ? snap.print.paper : "a4";
  const [W, H] = PAPERS[key];
  const small = key === "a5";
  const size = small ? 8.5 : 10;
  const margin = small ? 30 : 44;
  const lineH = size * 1.35;
  const contentW = W - margin * 2;

  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const italic = await doc.embedFont(StandardFonts.HelveticaOblique);
  const charset = new Set(regular.getCharacterSet());
  const S = (t) => String(t ?? "").split(/\r?\n/).map((p) => safeText(p, charset)).join("\n");
  const wrap = (t, font, s, width) => wrapLines(S(t), (x) => font.widthOfTextAtSize(x, s), width);

  // Same prescription -> same bytes: the dates come from the issue time, not from "now".
  const created = rx.issuedAt ? new Date(rx.issuedAt) : new Date();
  doc.setTitle(S(`Prescription ${rx.number || "(draft)"}`));
  doc.setAuthor(S(snap.clinic?.name || "Clinic"));
  doc.setProducer("Clinic Management SaaS");
  doc.setCreator("Clinic Management SaaS");
  doc.setCreationDate(created);
  doc.setModificationDate(created);

  const footerLines = wrap(snap.print?.footer || "", regular, size - 1.5, contentW).filter(Boolean).slice(0, 2);
  const bottomLimit = 16 + lineH * (footerLines.length + 1) + 14;

  const pages = [];
  let page;
  let y;
  const addPage = () => { page = doc.addPage([W, H]); pages.push(page); y = H - margin; };
  const text = (t, x, yy, s, font = regular, color = INK) => page.drawText(t, { x, y: yy, size: s, font, color });
  const rule = (yy, color = LINE, thickness = 0.7) => page.drawLine({ start: { x: margin, y: yy }, end: { x: W - margin, y: yy }, thickness, color });
  const rightText = (t, yy, s, font = regular, color = INK) => text(t, W - margin - font.widthOfTextAtSize(t, s), yy, s, font, color);

  function continuationHeader() {
    text(S(`Prescription ${rx.number} - ${snap.patient?.name || ""}`), margin, y - size, size, bold, GRAY);
    y -= size + 8;
    rule(y);
    y -= 10;
  }
  const ensure = (h, afterBreak) => {
    if (y - h < bottomLimit) { addPage(); continuationHeader(); if (afterBreak) afterBreak(); }
  };

  // Writes wrapped text line by line (moving to a new page when needed).
  function paragraph(t, { font = regular, s = size, color = INK, x = margin, width = contentW } = {}) {
    for (const line of wrap(t, font, s, width)) {
      ensure(lineH);
      y -= lineH;
      if (line) text(line, x, y + 3, s, font, color);
    }
  }

  // ----- Letterhead -----
  addPage();
  if (snap.print?.header === "blank") {
    y -= small ? 70 : 105; // empty space for pre-printed letterhead paper
  } else {
    const c = snap.clinic || {};
    text(S(c.name || ""), margin, y - size - 5, size + 6, bold, BRAND);
    y -= size + 12;
    if (snap.branch?.name && snap.branch.name !== c.name) paragraph(snap.branch.name, { font: bold, s: size + 1 });
    for (const l of c.addressLines || []) paragraph(l, { s: size - 0.5, color: GRAY });
    const contact = [c.phone && `Tel: ${c.phone}`, c.email && `Email: ${c.email}`, c.registrationNumber && `Reg. No: ${c.registrationNumber}`].filter(Boolean).join("   |   ");
    if (contact) paragraph(contact, { s: size - 0.5, color: GRAY });
    y -= 4;
    rule(y, BRAND, 1.2);
    y -= 10;
  }

  // ----- Title, number, date -----
  text("PRESCRIPTION", margin, y - size - 2, size + 3, bold);
  rightText(S(`No. ${rx.number}`), y - size - 2, size + 1, bold);
  y -= lineH + 6;
  rightText(S(`Date: ${formatDateShort(rx.date)}`), y - 2, size, regular, GRAY);
  y -= lineH + 4;

  if (rx.status === "cancelled") {
    paragraph(`CANCELLED${rx.cancelReason ? `: ${rx.cancelReason}` : ""}`, { font: bold, color: RED });
    y -= 2;
  }

  // ----- Patient and doctor -----
  rule(y);
  y -= 8;
  const p = snap.patient || {};
  const d = snap.doctor || {};
  const ageSex = [p.ageText && p.ageText !== "-" ? p.ageText : "", p.gender && p.gender !== "unknown" ? p.gender : ""].filter(Boolean).join(" / ");

  function infoRow(cells, widths) {
    const labelS = size - 2;
    const wrapped = cells.map((c, i) => wrap(c.value || "-", regular, size, contentW * widths[i] - 8));
    const h = labelS + 4 + Math.max(...wrapped.map((w) => w.length)) * lineH + 4;
    ensure(h);
    let x = margin;
    cells.forEach((c, i) => {
      text(S(c.label.toUpperCase()), x, y - labelS, labelS, bold, GRAY);
      wrapped[i].forEach((line, n) => text(line, x, y - labelS - 4 - (n + 1) * lineH + 3, size));
      x += contentW * widths[i];
    });
    y -= h;
  }
  infoRow([
    { label: "Patient", value: `${p.name || ""}${p.patientNumber ? ` (${p.patientNumber})` : ""}` },
    { label: "Age / sex", value: ageSex },
    { label: "Phone", value: p.phone },
  ], [0.5, 0.25, 0.25]);
  infoRow([
    { label: "Doctor", value: `${d.name || ""}${d.qualifications ? `, ${d.qualifications}` : ""}` },
    { label: "Reg. No.", value: d.registrationNumber },
    { label: "Weight", value: snap.weightKg ? `${snap.weightKg} kg` : "" },
  ], [0.5, 0.25, 0.25]);

  if ((snap.allergies || []).length > 0) paragraph(`Allergies: ${snap.allergies.join(", ")}`, { font: bold, color: RED });
  else paragraph("Allergies: none recorded", { color: GRAY });
  if ((snap.diagnoses || []).length > 0) paragraph(`Diagnosis: ${snap.diagnoses.join("; ")}`);
  y -= 4;
  rule(y);
  y -= 6;

  // ----- Medicines -----
  text("Rx", margin, y - size - 6, size + 8, italic, BRAND);
  y -= size + 14;

  const colX = [];
  COLUMNS.reduce((x, f) => { colX.push(x); return x + contentW * f; }, margin);
  const colW = COLUMNS.map((f) => contentW * f - 6);

  function tableHeader() {
    const h = lineH + 6;
    ensure(h + lineH * 2);
    page.drawRectangle({ x: margin, y: y - h, width: contentW, height: h, color: SHADE });
    HEAD.forEach((t, i) => text(t, colX[i] + 3, y - lineH + 1, size - 1, bold, GRAY));
    y -= h;
  }
  tableHeader();

  (rx.items || []).forEach((item, index) => {
    const parts = itemParts(item);
    const cells = [
      [{ t: String(index + 1), font: regular, color: GRAY }],
      [
        ...wrap(parts.name, bold, size, colW[1]).map((t) => ({ t, font: bold, color: INK })),
        ...(parts.form ? wrap(parts.form, regular, size - 1.5, colW[1]).map((t) => ({ t, font: regular, color: GRAY, s: size - 1.5 })) : []),
      ],
      wrap(parts.dose, regular, size, colW[2]).filter(Boolean).map((t) => ({ t, font: regular, color: INK })),
      wrap(parts.frequency, regular, size, colW[3]).filter(Boolean).map((t) => ({ t, font: regular, color: INK })),
      wrap(parts.duration, regular, size, colW[4]).filter(Boolean).map((t) => ({ t, font: regular, color: INK })),
      wrap(parts.instructions, regular, size, colW[5]).filter(Boolean).map((t) => ({ t, font: regular, color: INK })),
    ];
    const rowH = Math.max(...cells.map((c) => c.length), 1) * lineH + 8;
    ensure(rowH, tableHeader);
    cells.forEach((lines, i) => lines.forEach((l, n) => text(l.t, colX[i] + 3, y - 4 - (n + 1) * lineH + 3, l.s || size, l.font, l.color)));
    y -= rowH;
    rule(y);
  });
  if ((rx.items || []).length === 0) { paragraph("No medicines listed.", { color: GRAY }); }
  y -= 10;

  // ----- Advice, follow-up, signature -----
  if (rx.notes) {
    ensure(lineH * 2);
    text("Advice", margin, y - size, size - 1, bold, GRAY);
    y -= size + 2;
    paragraph(rx.notes);
    y -= 4;
  }
  if (rx.followUp?.date) {
    ensure(lineH * 2);
    text("Follow-up", margin, y - size, size - 1, bold, GRAY);
    y -= size + 2;
    paragraph(`${formatDateShort(rx.followUp.date)}${rx.followUp.note ? ` - ${rx.followUp.note}` : ""}`);
    y -= 4;
  }

  ensure(small ? 50 : 60);
  y -= small ? 26 : 34;
  const sigW = small ? 130 : 160;
  page.drawLine({ start: { x: W - margin - sigW, y }, end: { x: W - margin, y }, thickness: 0.8, color: INK });
  const signer = S(d.name || "");
  rightText(signer, y - lineH, size, bold);
  rightText("Doctor's signature", y - lineH * 2, size - 1.5, regular, GRAY);
  y -= lineH * 2;

  // ----- Footer, page numbers, cancelled mark on every page -----
  pages.forEach((pg, i) => {
    page = pg;
    footerLines.forEach((l, n) => text(l, margin, 16 + lineH * (footerLines.length - n), size - 1.5, regular, GRAY));
    text(S(rx.number || ""), margin, 16, size - 2, regular, GRAY);
    rightText(`Page ${i + 1} of ${pages.length}`, 16, size - 2, regular, GRAY);
    if (rx.status === "cancelled") {
      pg.drawText("CANCELLED", { x: W * 0.12, y: H * 0.32, size: small ? 60 : 86, font: bold, color: RED, opacity: 0.13, rotate: degrees(35) });
    }
  });

  return doc.save();
}
