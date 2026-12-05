import Appointment from "@/models/Appointment";
import Consultation from "@/models/Consultation";
import ConsultationTemplate from "@/models/ConsultationTemplate";
import Patient from "@/models/Patient";
import User from "@/models/User";
import { plain } from "@/lib/platform/queries";
import { scopeToClinic } from "@/lib/tenant/scope";
import { isObjectId } from "@/lib/validators";
import { buildSearchFilter, fullName } from "@/lib/patients/utils";
import { PAGE_SIZE } from "@/config/patient-options";
import { canEdit, canAddAddendum, canRead } from "@/lib/consultations/rules";
import { ensureDefaultTemplates } from "@/lib/consultations/service";

// Template as plain data for screens.
const templateOut = (t) => ({
  id: String(t._id), name: t.name, specialty: t.specialty || "", description: t.description || "",
  isActive: t.isActive !== false, sortOrder: t.sortOrder ?? 100,
  fields: (t.fields || []).map((f) => ({ key: f.key, label: f.label, type: f.type, unit: f.unit || "", options: f.options || [] })),
});

/** All templates of the clinic (standard ones are added the first time). */
export async function listTemplates(user, { activeOnly = false } = {}) {
  await ensureDefaultTemplates(user.clinicId);
  const filter = activeOnly ? { isActive: true } : {};
  const templates = await ConsultationTemplate.find(scopeToClinic(user, filter)).sort({ sortOrder: 1, name: 1 }).lean();
  return plain(templates.map(templateOut));
}

// What to show of a vitals record.
const vitalsOut = (v = {}) => ({
  temperatureC: v.temperatureC ?? null, pulse: v.pulse ?? null, bpSystolic: v.bpSystolic ?? null, bpDiastolic: v.bpDiastolic ?? null,
  respiratoryRate: v.respiratoryRate ?? null, spo2: v.spo2 ?? null, weightKg: v.weightKg ?? null, heightCm: v.heightCm ?? null,
  bmi: v.bmi ?? null, notes: v.notes || "",
});

/**
 * Everything the consultation screen needs. Null if it does not exist or the user may not read it
 * (a draft can only be read by its own doctor).
 */
export async function getConsultationScreen(user, id) {
  if (!isObjectId(id)) return null;
  const c = await Consultation.findOne(scopeToClinic(user, { _id: id })).lean();
  if (!c) return null;
  const isOwner = String(c.doctorId) === user.id;
  if (!canRead({ status: c.status, isOwner })) return null;

  const editable = canEdit({ status: c.status, isOwner });
  const [patient, doctor, appointment, previous, templates] = await Promise.all([
    Patient.findOne(scopeToClinic(user, { _id: c.patientId })).select("firstName lastName patientNumber gender dateOfBirth dobEstimated bloodGroup phone medicalHistory").lean(),
    User.findById(c.doctorId).select("name").lean(),
    Appointment.findOne(scopeToClinic(user, { _id: c.appointmentId })).select("startTime tokenNumber type reason status").lean(),
    Consultation.find(scopeToClinic(user, { patientId: c.patientId, status: "finalized", _id: { $ne: c._id } })).sort({ date: -1, createdAt: -1 }).limit(3).lean(),
    editable ? listTemplates(user, { activeOnly: true }) : [],
  ]);
  const prevDoctors = await User.find({ _id: { $in: previous.map((p) => p.doctorId) } }).select("name").lean();
  const doctorName = new Map(prevDoctors.map((d) => [String(d._id), d.name]));
  const history = patient?.medicalHistory || {};

  return plain({
    consultation: {
      id: String(c._id), status: c.status, date: c.date, appointmentId: String(c.appointmentId),
      patientId: String(c.patientId), doctorId: String(c.doctorId), doctorName: doctor?.name || "Doctor",
      vitals: vitalsOut(c.vitals),
      complaint: c.complaint || "", historyOfIllness: c.historyOfIllness || "", examination: c.examination || "",
      diagnoses: (c.diagnoses || []).map((d) => ({ name: d.name, code: d.code || "", kind: d.kind })),
      plan: c.plan || "", advice: c.advice || "", followUpDate: c.followUpDate || "", followUpNote: c.followUpNote || "",
      template: c.template?.name
        ? { id: c.template.templateId ? String(c.template.templateId) : "", name: c.template.name, fields: (c.template.fields || []).map((f) => ({ key: f.key, label: f.label, type: f.type, unit: f.unit || "", options: f.options || [] })) }
        : { id: "", name: "", fields: [] },
      templateValues: c.templateValues || {},
      finalizedAt: c.finalizedAt || null,
      addenda: (c.addenda || []).map((a) => ({ text: a.text, byName: a.byName || "Doctor", at: a.at })),
      updatedAt: c.updatedAt,
    },
    patient: patient ? {
      id: String(patient._id), name: fullName(patient), patientNumber: patient.patientNumber, gender: patient.gender,
      dateOfBirth: patient.dateOfBirth || null, dobEstimated: Boolean(patient.dobEstimated), bloodGroup: patient.bloodGroup || "", phone: patient.phone || "",
      allergies: history.allergies || [], chronicConditions: history.chronicConditions || [], currentMedications: history.currentMedications || "",
    } : null,
    appointment: appointment ? { time: appointment.startTime, token: appointment.tokenNumber || null, type: appointment.type, reason: appointment.reason || "", status: appointment.status } : null,
    editable,
    canAddAddendum: canAddAddendum({ status: c.status, isOwner }),
    isOwner,
    templates,
    previous: previous.map((p) => ({
      id: String(p._id), date: p.date, doctorName: doctorName.get(String(p.doctorId)) || "Doctor",
      complaint: (p.complaint || "").slice(0, 140), diagnoses: (p.diagnoses || []).map((d) => d.name),
    })),
  });
}

/** Consultations list: finalized ones, plus the user's own drafts. */
export async function listConsultations(user, { q = "", status = "", mine = false, page = 1 } = {}) {
  const conditions = [{ $or: [{ status: "finalized" }, { doctorId: user.id }] }];
  if (status === "draft" || status === "finalized") conditions.push({ status });
  if (mine) conditions.push({ doctorId: user.id });

  if (q.trim()) {
    const patients = await Patient.find(scopeToClinic(user, buildSearchFilter(q))).select("_id").limit(200).lean();
    conditions.push({ patientId: { $in: patients.map((p) => p._id) } });
  }

  const filter = scopeToClinic(user, { $and: conditions });
  const current = Math.max(1, Math.floor(Number(page)) || 1);
  const [total, rows] = await Promise.all([
    Consultation.countDocuments(filter),
    Consultation.find(filter).sort({ date: -1, createdAt: -1 }).skip((current - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
  ]);

  const [patients, doctors] = await Promise.all([
    Patient.find(scopeToClinic(user, { _id: { $in: rows.map((r) => r.patientId) } })).select("firstName lastName patientNumber").lean(),
    User.find({ _id: { $in: rows.map((r) => r.doctorId) } }).select("name").lean(),
  ]);
  const patientById = new Map(patients.map((p) => [String(p._id), p]));
  const doctorById = new Map(doctors.map((d) => [String(d._id), d.name]));

  return plain({
    total, page: current, pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    consultations: rows.map((r) => {
      const p = patientById.get(String(r.patientId)) || {};
      return {
        id: String(r._id), date: r.date, status: r.status,
        patientId: String(r.patientId), patientName: p.firstName ? fullName(p) : "Unknown patient", patientNumber: p.patientNumber || "",
        doctorName: doctorById.get(String(r.doctorId)) || "Doctor",
        complaint: (r.complaint || "").slice(0, 100), diagnoses: (r.diagnoses || []).map((d) => d.name),
        isMine: String(r.doctorId) === user.id,
      };
    }),
  });
}

/** A patient's medical record (EMR): visits newest first, plus a table of recent vitals. */
export async function listPatientConsultations(user, patientId) {
  if (!isObjectId(patientId)) return { visits: [], vitals: [] };
  const rows = await Consultation.find(scopeToClinic(user, { patientId, $or: [{ status: "finalized" }, { doctorId: user.id }] }))
    .sort({ date: -1, createdAt: -1 }).limit(20).lean();
  const doctors = await User.find({ _id: { $in: rows.map((r) => r.doctorId) } }).select("name").lean();
  const doctorById = new Map(doctors.map((d) => [String(d._id), d.name]));

  const visits = rows.map((r) => ({
    id: String(r._id), date: r.date, status: r.status, doctorName: doctorById.get(String(r.doctorId)) || "Doctor",
    complaint: (r.complaint || "").slice(0, 140), diagnoses: (r.diagnoses || []).map((d) => d.name),
  }));
  const vitals = rows
    .filter((r) => r.status === "finalized" && r.vitals && (r.vitals.pulse || r.vitals.bpSystolic || r.vitals.temperatureC || r.vitals.spo2 || r.vitals.weightKg))
    .slice(0, 8)
    .map((r) => ({ id: String(r._id), date: r.date, ...vitalsOut(r.vitals) }));
  return plain({ visits, vitals });
}
