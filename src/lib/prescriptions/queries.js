import mongoose from "mongoose";
import Consultation from "@/models/Consultation";
import Patient from "@/models/Patient";
import Prescription from "@/models/Prescription";
import User from "@/models/User";
import { COMMON_MEDICINES } from "@/config/prescription-options";
import { PAGE_SIZE } from "@/config/patient-options";
import { plain } from "@/lib/platform/queries";
import { scopeToClinic } from "@/lib/tenant/scope";
import { buildSearchFilter } from "@/lib/patients/utils";
import { isObjectId } from "@/lib/validators";

// Drafts are private to their doctor. Issued and cancelled prescriptions can be read by anyone who may view prescriptions.
const visibleTo = (user) => ({ $or: [{ status: { $in: ["issued", "cancelled"] } }, { doctorId: user.id }] });

const summary = (items = []) => items.slice(0, 3).map((i) => i.name).join(", ") + (items.length > 3 ? ` and ${items.length - 3} more` : "");

/** Medicine names to offer while typing: the clinic's own most used first, then a common list. */
export async function getMedicineSuggestions(user) {
  const used = await Prescription.aggregate([
    { $match: { clinicId: new mongoose.Types.ObjectId(user.clinicId), status: { $in: ["issued", "cancelled"] } } },
    { $unwind: "$items" },
    { $group: { _id: { $toLower: "$items.name" }, name: { $first: "$items.name" }, n: { $sum: 1 } } },
    { $sort: { n: -1 } },
    { $limit: 150 },
  ]);
  const seen = new Set();
  const names = [];
  for (const name of [...used.map((u) => u.name), ...COMMON_MEDICINES]) {
    const key = name.toLowerCase();
    if (!seen.has(key)) { seen.add(key); names.push(name); }
  }
  return names;
}

// What the PDF and the print page need (the snapshot makes it identical on every reprint).
export function printable(rx) {
  return {
    id: String(rx._id), number: rx.prescriptionNumber || "", date: rx.date || "", status: rx.status,
    cancelReason: rx.cancelReason || "", cancelledAt: rx.cancelledAt || null,
    items: (rx.items || []).map((i) => ({
      name: i.name, strength: i.strength || "", form: i.form || "", dose: i.dose || "", frequency: i.frequency || "",
      frequencyText: i.frequencyText || "", durationValue: i.durationValue ?? null, durationUnit: i.durationUnit || null,
      timing: i.timing || "", instructions: i.instructions || "",
    })),
    notes: rx.notes || "",
    followUp: rx.followUp?.date ? { date: rx.followUp.date, note: rx.followUp.note || "" } : null,
    issuedAt: rx.issuedAt ? new Date(rx.issuedAt).toISOString() : null,
    snapshot: rx.snapshot || null,
  };
}

/** A prescription the user is allowed to see, or null. */
export async function loadPrescription(user, id) {
  if (!isObjectId(id)) return null;
  return Prescription.findOne(scopeToClinic(user, { _id: id, ...visibleTo(user) })).lean();
}

/** Everything the prescription page needs. */
export async function getPrescriptionDetail(user, id) {
  const rx = await loadPrescription(user, id);
  if (!rx) return null;
  const isOwner = String(rx.doctorId) === user.id;

  const [consultation, patient, doctor] = await Promise.all([
    Consultation.findOne(scopeToClinic(user, { _id: rx.consultationId })).select("diagnoses date status").lean(),
    Patient.findOne(scopeToClinic(user, { _id: rx.patientId })).select("firstName lastName patientNumber medicalHistory").lean(),
    User.findById(rx.doctorId).select("name").lean(),
  ]);
  const name = patient ? [patient.firstName, patient.lastName].filter(Boolean).join(" ") : "Unknown patient";

  return plain({
    rx: { ...printable(rx), consultationId: String(rx.consultationId), patientId: String(rx.patientId), doctorId: String(rx.doctorId), createdAt: rx.createdAt },
    isOwner,
    canEdit: isOwner && rx.status === "draft",
    canCancel: isOwner && (rx.status === "draft" || rx.status === "issued"),
    doctorName: doctor?.name || "Doctor",
    patient: { id: String(rx.patientId), name, patientNumber: patient?.patientNumber || "", allergies: patient?.medicalHistory?.allergies || [] },
    diagnoses: (consultation?.diagnoses || []).map((d) => d.name),
    consultationDate: consultation?.date || "",
  });
}

/** For the print page and the PDF: only issued or cancelled prescriptions can be printed. */
export async function getPrescriptionForPrint(user, id) {
  const rx = await loadPrescription(user, id);
  if (!rx || rx.status === "draft" || !rx.snapshot) return null;
  return plain(printable(rx));
}

/** List of prescriptions: issued ones plus the user's own drafts. */
export async function listPrescriptions(user, { q = "", status = "", mine = false, page = 1 } = {}) {
  const conditions = [visibleTo(user)];
  if (["draft", "issued", "cancelled"].includes(status)) conditions.push({ status });
  if (mine) conditions.push({ doctorId: user.id });
  if (q.trim()) {
    const patients = await Patient.find(scopeToClinic(user, buildSearchFilter(q))).select("_id").limit(200).lean();
    conditions.push({ patientId: { $in: patients.map((p) => p._id) } });
  }
  const filter = scopeToClinic(user, { $and: conditions });
  const current = Math.max(1, Math.floor(Number(page)) || 1);

  const [total, rows] = await Promise.all([
    Prescription.countDocuments(filter),
    Prescription.find(filter).sort({ createdAt: -1 }).skip((current - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
  ]);
  const [patients, doctors] = await Promise.all([
    Patient.find(scopeToClinic(user, { _id: { $in: rows.map((r) => r.patientId) } })).select("firstName lastName patientNumber").lean(),
    User.find({ _id: { $in: rows.map((r) => r.doctorId) } }).select("name").lean(),
  ]);
  const patientById = new Map(patients.map((p) => [String(p._id), p]));
  const doctorById = new Map(doctors.map((d) => [String(d._id), d.name]));

  return plain({
    total, page: current, pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    prescriptions: rows.map((r) => {
      const p = patientById.get(String(r.patientId)) || {};
      return {
        id: String(r._id), number: r.prescriptionNumber || "", status: r.status, date: r.date || "",
        createdAt: r.createdAt, patientId: String(r.patientId),
        patientName: p.firstName ? [p.firstName, p.lastName].filter(Boolean).join(" ") : "Unknown patient", patientNumber: p.patientNumber || "",
        doctorName: doctorById.get(String(r.doctorId)) || "Doctor", medicines: summary(r.items), isMine: String(r.doctorId) === user.id,
      };
    }),
  });
}

/** Prescriptions of one consultation (for the consultation page). */
export async function listConsultationPrescriptions(user, consultationId) {
  if (!isObjectId(consultationId)) return [];
  const rows = await Prescription.find(scopeToClinic(user, { consultationId, ...visibleTo(user) })).sort({ createdAt: -1 }).lean();
  return plain(rows.map((r) => ({ id: String(r._id), number: r.prescriptionNumber || "", status: r.status, date: r.date || "", medicines: summary(r.items) })));
}

/** A patient's recent prescriptions (for the medical record). */
export async function listPatientPrescriptions(user, patientId) {
  if (!isObjectId(patientId)) return [];
  const rows = await Prescription.find(scopeToClinic(user, { patientId, ...visibleTo(user) })).sort({ createdAt: -1 }).limit(10).lean();
  const doctors = await User.find({ _id: { $in: rows.map((r) => r.doctorId) } }).select("name").lean();
  const doctorById = new Map(doctors.map((d) => [String(d._id), d.name]));
  return plain(rows.map((r) => ({
    id: String(r._id), number: r.prescriptionNumber || "", status: r.status, date: r.date || "",
    doctorName: doctorById.get(String(r.doctorId)) || "Doctor", medicines: summary(r.items),
  })));
}

/**
 * What the new-prescription screen needs. Null unless the user is the doctor of that consultation.
 */
export async function getPrescribingContext(user, consultationId) {
  if (!isObjectId(consultationId)) return null;
  const consultation = await Consultation.findOne(scopeToClinic(user, { _id: consultationId })).lean();
  if (!consultation || String(consultation.doctorId) !== user.id) return null;
  const patient = await Patient.findOne(scopeToClinic(user, { _id: consultation.patientId })).select("firstName lastName patientNumber medicalHistory").lean();
  return plain({
    consultationId: String(consultation._id),
    date: consultation.date,
    diagnoses: (consultation.diagnoses || []).map((d) => d.name),
    patient: {
      id: String(consultation.patientId),
      name: patient ? [patient.firstName, patient.lastName].filter(Boolean).join(" ") : "Unknown patient",
      patientNumber: patient?.patientNumber || "",
      allergies: patient?.medicalHistory?.allergies || [],
    },
  });
}
