import Link from "next/link";
import { notFound } from "next/navigation";
import PageHeader from "@/components/ui/PageHeader";
import { StateBadge } from "@/components/ui/StatusBadge";
import MedicalHistoryForm from "@/components/patients/MedicalHistoryForm";
import DocumentsPanel from "@/components/patients/DocumentsPanel";
import PatientActions from "@/components/patients/PatientActions";
import { requirePermission } from "@/lib/auth/guards";
import { can } from "@/lib/auth/permissions";
import { getPatientDetail } from "@/lib/patients/queries";
import { listPatientAppointments } from "@/lib/appointments/queries";
import { listPatientConsultations } from "@/lib/consultations/queries";
import { listPatientPrescriptions } from "@/lib/prescriptions/queries";
import { formatAge, fullName } from "@/lib/patients/utils";
import { formatDate } from "@/lib/format";
import { env } from "@/config/env";
import { GENDERS } from "@/config/patient-options";

export const metadata = { title: "Patient" };
export const dynamic = "force-dynamic";

const GENDER_LABEL = Object.fromEntries(GENDERS.map((g) => [g.value, g.label]));

// One patient: details, medical history and documents.
export default async function PatientPage({ params }) {
  const user = await requirePermission("patients:view");
  const { id } = await params;
  const detail = await getPatientDetail(user, id);
  if (!detail) notFound();

  const { patient, documents } = detail;
  const appointments = await listPatientAppointments(user, patient.id);
  const canBook = can(user.role, "appointments:create") && patient.isActive;
  // The medical record is only for roles that may see consultations (not reception or accounts).
  const canSeeEmr = can(user.role, "consultations:view");
  const emr = canSeeEmr ? await listPatientConsultations(user, patient.id) : null;
  const rxList = can(user.role, "prescriptions:view") ? await listPatientPrescriptions(user, patient.id) : [];
  const canUpdate = can(user.role, "patients:update");
  const canArchive = can(user.role, "patients:delete");
  const name = fullName(patient);

  const a = patient.address;
  const address = [a.line1, a.line2, a.city, a.state, a.postalCode, a.country].filter(Boolean).join(", ");
  const ec = patient.emergencyContact;
  const emergency = [ec.name, ec.relation && `(${ec.relation})`, ec.phone].filter(Boolean).join(" ");
  const age = formatAge(patient.dateOfBirth);

  const details = [
    { label: "Age", value: patient.dobEstimated && age !== "-" ? `About ${age}` : age },
    { label: "Date of birth", value: patient.dobEstimated ? "Not recorded" : formatDate(patient.dateOfBirth) },
    { label: "Gender", value: GENDER_LABEL[patient.gender] || "-" },
    { label: "Blood group", value: patient.bloodGroup || "-" },
    { label: "Phone", value: patient.phone || "-" },
    { label: "Email", value: patient.email || "-" },
    { label: "Registered", value: `${formatDate(patient.createdAt)}${patient.branchName ? `, ${patient.branchName}` : ""}` },
  ];

  return (
    <>
      <p className="breadcrumb"><Link href="/dashboard/patients">Patients</Link> / {name}</p>
      <PageHeader title={name} description={`Patient number ${patient.patientNumber}`}>
        <div className="button-row">
          {!patient.isActive ? <StateBadge status="cancelled" /> : null}
          {canUpdate ? <Link href={`/dashboard/patients/${patient.id}/edit`} className="btn btn-ghost">Edit details</Link> : null}
          {canArchive ? <PatientActions patientId={patient.id} isActive={patient.isActive} patientName={name} /> : null}
        </div>
      </PageHeader>

      <section className="panel">
        <h2>Details</h2>
        <dl className="status-grid">
          {details.map((d) => (
            <div key={d.label} className="status-item"><dt>{d.label}</dt><dd>{d.value}</dd></div>
          ))}
        </dl>
        <dl className="status-grid">
          <div className="status-item"><dt>Address</dt><dd>{address || "-"}</dd></div>
          <div className="status-item"><dt>Emergency contact</dt><dd>{emergency || "-"}</dd></div>
        </dl>
        {patient.notes ? <p className="note-text">{patient.notes}</p> : null}
      </section>

      <section className="panel">
        <h2>Medical history</h2>
        {patient.medicalHistory.updatedAt ? <p className="muted small">Last updated {formatDate(patient.medicalHistory.updatedAt)}</p> : null}
        <MedicalHistoryForm patientId={patient.id} history={patient.medicalHistory} canEdit={canUpdate && patient.isActive} />
      </section>

      <section className="panel">
        <h2>Documents</h2>
        <DocumentsPanel
          patientId={patient.id}
          documents={documents}
          canUpload={canUpdate}
          archived={!patient.isActive}
          maxMb={Math.floor(env.storageMaxBytes / 1024 / 1024)}
        />
      </section>

      {emr ? (
        <section className="panel">
          <h2>Medical record</h2>
          {emr.visits.length === 0 ? <p className="muted">No consultations recorded yet.</p> : (
            <>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Date</th><th>Doctor</th><th>Complaint / diagnosis</th><th>Status</th></tr></thead>
                  <tbody>
                    {emr.visits.map((v) => (
                      <tr key={v.id}>
                        <td><Link href={`/dashboard/consultations/${v.id}`} className="table-link">{formatDate(v.date)}</Link></td>
                        <td>{v.doctorName}</td>
                        <td>{v.diagnoses.length ? v.diagnoses.join(", ") : v.complaint || "-"}</td>
                        <td><StateBadge status={v.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {rxList.length > 0 ? (
                <>
                  <h3>Prescriptions</h3>
                  <div className="table-wrap">
                    <table className="table">
                      <thead><tr><th>Number</th><th>Date</th><th>Medicines</th><th>Doctor</th><th>Status</th></tr></thead>
                      <tbody>
                        {rxList.map((r) => (
                          <tr key={r.id}>
                            <td><Link href={`/dashboard/prescriptions/${r.id}`} className="table-link">{r.number || "Draft"}</Link></td>
                            <td>{r.date ? formatDate(r.date) : "-"}</td>
                            <td>{r.medicines || "-"}</td>
                            <td>{r.doctorName}</td>
                            <td><StateBadge status={r.status} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : null}
              {emr.vitals.length > 0 ? (
                <>
                  <h3>Recent vital signs</h3>
                  <div className="table-wrap">
                    <table className="table">
                      <thead><tr><th>Date</th><th>BP</th><th>Pulse</th><th>Temp</th><th>SpO2</th><th>Weight</th><th>BMI</th></tr></thead>
                      <tbody>
                        {emr.vitals.map((v) => (
                          <tr key={v.id}>
                            <td>{formatDate(v.date)}</td>
                            <td>{v.bpSystolic !== null ? `${v.bpSystolic}/${v.bpDiastolic}` : "-"}</td>
                            <td>{v.pulse ?? "-"}</td>
                            <td>{v.temperatureC !== null ? `${v.temperatureC} °C` : "-"}</td>
                            <td>{v.spo2 !== null ? `${v.spo2}%` : "-"}</td>
                            <td>{v.weightKg !== null ? `${v.weightKg} kg` : "-"}</td>
                            <td>{v.bmi ?? "-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : null}
            </>
          )}
        </section>
      ) : null}

      <section className="panel">
        <div className="panel-head">
          <h2>Appointments</h2>
          {canBook ? <Link href={`/dashboard/appointments/new?patientId=${patient.id}`} className="btn btn-primary btn-small">Book appointment</Link> : null}
        </div>
        {appointments.length === 0 ? (
          <p className="muted">No appointments yet. Consultations and prescriptions will appear here from V8 and V9.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Date</th><th>Time</th><th>Doctor</th><th>Reason</th><th>Status</th></tr></thead>
              <tbody>
                {appointments.map((a) => (
                  <tr key={a.id}>
                    <td><Link href={`/dashboard/appointments/${a.id}`} className="table-link">{formatDate(a.date)}</Link></td>
                    <td>{a.time}{a.type === "walk_in" ? " (walk-in)" : ""}</td>
                    <td>{a.doctorName}</td>
                    <td>{a.reason || "-"}</td>
                    <td><StateBadge status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
