import Consultation from "@/models/Consultation";
import Counter from "@/models/Counter";
import Patient from "@/models/Patient";
import { ApiError } from "@/lib/api-handler";
import { getClinicClock } from "@/lib/appointments/service";
import { findAllergyConflicts } from "@/lib/prescriptions/allergy";
import { issueProblem } from "@/lib/prescriptions/input";
import { buildPrescriptionSnapshot } from "@/lib/prescriptions/snapshot";
import { scopeToClinic } from "@/lib/tenant/scope";

// RX-000001, RX-000002 ... (each clinic counts on its own)
export const formatRxNumber = (n) => `RX-${String(n).padStart(6, "0")}`;

// The database adds 1 in one step, so two doctors can never get the same number.
export async function nextRxNumber(clinicId) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const counter = await Counter.findOneAndUpdate({ clinicId, name: "prescription" }, { $inc: { seq: 1 } }, { upsert: true, new: true });
      return formatRxNumber(counter.seq);
    } catch (error) {
      if (error?.code === 11000) continue;
      throw error;
    }
  }
  throw new Error("Could not create a prescription number.");
}

/**
 * Issues a draft prescription: checks it, freezes the details, gives it its number.
 * If the allergy reminder finds a possible clash, the doctor must confirm (acknowledgeAllergies).
 * The doc is a loaded Prescription document; it is saved here.
 */
export async function issuePrescription(user, doc, { acknowledgeAllergies = false } = {}) {
  const problem = issueProblem(doc.items);
  if (problem) throw new ApiError(problem, 400);

  const patient = await Patient.findOne(scopeToClinic(user, { _id: doc.patientId })).select("medicalHistory").lean();
  const conflicts = findAllergyConflicts(doc.items.map((i) => ({ name: i.name, strength: i.strength })), patient?.medicalHistory?.allergies || []);
  if (conflicts.length > 0 && !acknowledgeAllergies) {
    throw new ApiError("The allergy check found a possible clash. Please review it.", 409, { code: "allergy", conflicts });
  }

  const consultation = await Consultation.findOne(scopeToClinic(user, { _id: doc.consultationId })).lean();
  if (!consultation) throw new ApiError("The consultation of this prescription was not found.", 404);

  const clock = await getClinicClock(user.clinicId);
  doc.snapshot = await buildPrescriptionSnapshot(user, consultation);
  doc.followUp = consultation.followUpDate ? { date: consultation.followUpDate, note: consultation.followUpNote || "" } : undefined;
  if (conflicts.length > 0) doc.allergyAcknowledged = { conflicts, by: user.id, at: clock.now };
  doc.prescriptionNumber = await nextRxNumber(user.clinicId);
  doc.date = clock.today;
  doc.issuedAt = clock.now;
  doc.status = "issued";
  doc.updatedBy = user.id;
  await doc.save();
  return doc;
}
