import Patient from "@/models/Patient";
import PatientDocument from "@/models/PatientDocument";
import Branch from "@/models/Branch";
import { plain } from "@/lib/platform/queries";
import { scopeToClinic } from "@/lib/tenant/scope";
import { buildSearchFilter } from "@/lib/patients/utils";
import { isObjectId } from "@/lib/validators";
import { PAGE_SIZE } from "@/config/patient-options";

const EMPTY_ADDRESS = { line1: "", line2: "", city: "", state: "", postalCode: "", country: "" };

/** One page of patients for the list screen. Always limited to the user's own clinic. */
export async function listPatients(user, { q = "", status = "active", page = 1 } = {}) {
  const filter = { ...buildSearchFilter(q) };
  if (status === "active") filter.isActive = true;
  else if (status === "archived") filter.isActive = false;

  const scoped = scopeToClinic(user, filter);
  const currentPage = Math.max(1, Math.floor(Number(page)) || 1);

  const [total, patients] = await Promise.all([
    Patient.countDocuments(scoped),
    Patient.find(scoped)
      .sort({ createdAt: -1 })
      .skip((currentPage - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .select("patientNumber firstName lastName gender dateOfBirth phone isActive createdAt")
      .lean(),
  ]);

  return plain({
    total,
    page: currentPage,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    patients: patients.map((p) => ({
      id: String(p._id),
      patientNumber: p.patientNumber,
      firstName: p.firstName,
      lastName: p.lastName || "",
      gender: p.gender,
      dateOfBirth: p.dateOfBirth || null,
      phone: p.phone || "",
      isActive: p.isActive !== false,
      createdAt: p.createdAt,
    })),
  });
}

/** Everything the patient page needs. Returns null if the patient is not in the user's clinic. */
export async function getPatientDetail(user, id) {
  if (!isObjectId(id)) return null;
  const patient = await Patient.findOne(scopeToClinic(user, { _id: id })).lean();
  if (!patient) return null;

  const [documents, branch] = await Promise.all([
    PatientDocument.find(scopeToClinic(user, { patientId: id })).sort({ createdAt: -1 }).lean(),
    patient.branchId ? Branch.findOne(scopeToClinic(user, { _id: patient.branchId })).select("name").lean() : null,
  ]);

  const history = patient.medicalHistory || {};
  return plain({
    patient: {
      id: String(patient._id),
      patientNumber: patient.patientNumber,
      firstName: patient.firstName,
      lastName: patient.lastName || "",
      gender: patient.gender,
      dateOfBirth: patient.dateOfBirth || null,
      dobEstimated: Boolean(patient.dobEstimated),
      phone: patient.phone || "",
      email: patient.email || "",
      bloodGroup: patient.bloodGroup || "",
      address: { ...EMPTY_ADDRESS, ...(patient.address || {}) },
      emergencyContact: { name: "", phone: "", relation: "", ...(patient.emergencyContact || {}) },
      notes: patient.notes || "",
      isActive: patient.isActive !== false,
      createdAt: patient.createdAt,
      updatedAt: patient.updatedAt,
      branchName: branch?.name || "",
      medicalHistory: {
        allergies: history.allergies || [],
        chronicConditions: history.chronicConditions || [],
        currentMedications: history.currentMedications || "",
        pastSurgeries: history.pastSurgeries || "",
        familyHistory: history.familyHistory || "",
        notes: history.notes || "",
        updatedAt: history.updatedAt || null,
      },
    },
    documents: documents.map((d) => ({
      id: String(d._id),
      title: d.title,
      category: d.category,
      fileName: d.fileName,
      contentType: d.contentType,
      size: d.size,
      createdAt: d.createdAt,
    })),
  });
}

/** Small numbers for the dashboard. */
export async function getPatientStats(user) {
  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);
  const [total, today] = await Promise.all([
    Patient.countDocuments(scopeToClinic(user, { isActive: true })),
    Patient.countDocuments(scopeToClinic(user, { isActive: true, createdAt: { $gte: startOfToday } })),
  ]);
  return { total, today };
}
