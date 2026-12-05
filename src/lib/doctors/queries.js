import User from "@/models/User";
import Branch from "@/models/Branch";
import DoctorProfile from "@/models/DoctorProfile";
import Clinic from "@/models/Clinic";
import { ROLES } from "@/config/constants";
import { mergeSettings } from "@/config/clinic-options";
import { plain } from "@/lib/platform/queries";
import { scopeToClinic } from "@/lib/tenant/scope";
import { isObjectId } from "@/lib/validators";
import { workingDaysOf } from "@/lib/doctors/input";

/** Makes sure a doctor has a profile record. Safe to call many times. */
export async function ensureDoctorProfile(clinicId, userId) {
  try {
    await DoctorProfile.findOneAndUpdate({ clinicId, userId }, { $setOnInsert: { clinicId, userId } }, { upsert: true });
  } catch (error) {
    if (error?.code !== 11000) throw error; // two requests at once: the other one created it
  }
}

/** All doctors of the clinic with their profile summary. */
export async function listDoctors(user) {
  const [doctors, clinic, branches] = await Promise.all([
    User.find(scopeToClinic(user, { role: ROLES.DOCTOR })).sort({ isActive: -1, name: 1 }).lean(),
    Clinic.findById(user.clinicId).select("settings").lean(),
    Branch.find(scopeToClinic(user)).select("name").lean(),
  ]);
  const profiles = await DoctorProfile.find(scopeToClinic(user, { userId: { $in: doctors.map((d) => d._id) } })).lean();
  const profileOf = new Map(profiles.map((p) => [String(p.userId), p]));
  const branchName = new Map(branches.map((b) => [String(b._id), b.name]));

  return plain({
    currency: mergeSettings(clinic?.settings).currency,
    doctors: doctors.map((d) => {
      const p = profileOf.get(String(d._id)) || {};
      return {
        id: String(d._id),
        name: d.name,
        isActive: d.isActive !== false,
        specialty: p.specialty || "",
        consultationFee: p.consultationFee || 0,
        isAcceptingAppointments: p.isAcceptingAppointments !== false,
        branchNames: (d.branchIds || []).map((b) => branchName.get(String(b))).filter(Boolean),
        workingDays: workingDaysOf(p.schedule),
      };
    }),
  });
}

/** One doctor with profile, schedule, leaves and the branches the doctor works in. */
export async function getDoctorDetail(user, id) {
  if (!isObjectId(id)) return null;
  const doctor = await User.findOne(scopeToClinic(user, { _id: id, role: ROLES.DOCTOR })).lean();
  if (!doctor) return null;

  const [profile, clinic, branches] = await Promise.all([
    DoctorProfile.findOne(scopeToClinic(user, { userId: id })).lean(),
    Clinic.findById(user.clinicId).select("settings").lean(),
    Branch.find(scopeToClinic(user, { _id: { $in: doctor.branchIds || [] } })).sort({ isMain: -1, name: 1 }).select("name isActive").lean(),
  ]);
  const p = profile || {};
  const settings = mergeSettings(clinic?.settings);

  return plain({
    doctor: {
      id: String(doctor._id),
      name: doctor.name,
      email: doctor.email,
      isActive: doctor.isActive !== false,
      branchIds: (doctor.branchIds || []).map(String),
    },
    profile: {
      specialty: p.specialty || "",
      qualifications: p.qualifications || "",
      registrationNumber: p.registrationNumber || "",
      experienceYears: p.experienceYears ?? "",
      consultationFee: p.consultationFee ?? 0,
      bio: p.bio || "",
      isAcceptingAppointments: p.isAcceptingAppointments !== false,
      slotMinutes: p.slotMinutes ?? "",
    },
    schedule: (p.schedule || []).map((b) => ({ branchId: String(b.branchId), day: b.day, start: b.start, end: b.end })),
    leaves: (p.leaves || []).map((l) => ({ from: l.from, to: l.to, reason: l.reason || "" })),
    branches: branches.map((b) => ({ id: String(b._id), name: b.name, isActive: b.isActive !== false })),
    clinic: {
      currency: settings.currency,
      slotMinutes: settings.slotMinutes,
      workingDays: settings.workingDays,
      openTime: settings.openTime,
      closeTime: settings.closeTime,
    },
  });
}
