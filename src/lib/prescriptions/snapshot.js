import Branch from "@/models/Branch";
import Clinic from "@/models/Clinic";
import DoctorProfile from "@/models/DoctorProfile";
import Patient from "@/models/Patient";
import User from "@/models/User";
import { mergeSettings } from "@/config/clinic-options";
import { scopeToClinic } from "@/lib/tenant/scope";
import { formatAge, fullName } from "@/lib/patients/utils";

/**
 * Collects the details printed on a prescription, as they are today.
 * They are saved with the prescription when it is issued, so later changes to the clinic,
 * the doctor's profile or the patient never alter a prescription that was already issued.
 */
export async function buildPrescriptionSnapshot(user, consultation) {
  const [clinic, patient, doctor, profile, branch] = await Promise.all([
    Clinic.findById(user.clinicId).lean(),
    Patient.findOne(scopeToClinic(user, { _id: consultation.patientId })).lean(),
    User.findById(consultation.doctorId).select("name").lean(),
    DoctorProfile.findOne(scopeToClinic(user, { userId: consultation.doctorId })).lean(),
    Branch.findOne(scopeToClinic(user, { _id: consultation.branchId })).lean(),
  ]);
  const settings = mergeSettings(clinic?.settings);
  const place = branch?.address?.line1 || branch?.address?.city ? branch.address : clinic?.address || {};
  const addressLines = [
    [place.line1, place.line2].filter(Boolean).join(", "),
    [place.city, place.state, place.postalCode, place.country].filter(Boolean).join(", "),
  ].filter(Boolean);

  return {
    clinic: {
      name: clinic?.name || "",
      addressLines,
      phone: branch?.phone || clinic?.phone || "",
      email: branch?.email || clinic?.email || "",
      registrationNumber: clinic?.registrationNumber || "",
    },
    branch: { name: branch?.name || "" },
    doctor: {
      name: doctor?.name || "",
      specialty: profile?.specialty || "",
      qualifications: profile?.qualifications || "",
      registrationNumber: profile?.registrationNumber || "",
    },
    patient: {
      name: patient ? fullName(patient) : "",
      patientNumber: patient?.patientNumber || "",
      gender: patient?.gender || "unknown",
      ageText: patient?.dateOfBirth ? `${patient.dobEstimated ? "About " : ""}${formatAge(patient.dateOfBirth)}` : "",
      phone: patient?.phone || "",
    },
    allergies: patient?.medicalHistory?.allergies || [],
    diagnoses: (consultation.diagnoses || []).map((d) => d.name),
    weightKg: consultation.vitals?.weightKg || null,
    print: { paper: settings.printPaper, header: settings.printHeader, footer: settings.prescriptionFooter || "" },
  };
}
