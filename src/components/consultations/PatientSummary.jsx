import Link from "next/link";
import { formatAge } from "@/lib/patients/utils";

// The patient at a glance. Allergies are shown first and in a warning box so they are never missed.
export default function PatientSummary({ patient, appointment }) {
  if (!patient) return <p className="muted">Patient record not found.</p>;
  const age = formatAge(patient.dateOfBirth);

  return (
    <div className="summary">
      <div>
        <strong className="summary-name">{patient.name}</strong> <code>{patient.patientNumber}</code>
        <small className="muted block">
          {[patient.dobEstimated && age !== "-" ? `About ${age}` : age !== "-" ? age : "", patient.gender !== "unknown" ? patient.gender : "", patient.bloodGroup].filter(Boolean).join(", ")}
        </small>
      </div>

      {patient.allergies.length > 0 ? (
        <div className="allergy-alert" role="note">
          <strong>Allergies</strong>
          <span>{patient.allergies.join(", ")}</span>
        </div>
      ) : (
        <p className="muted small">No allergies recorded.</p>
      )}
      {patient.chronicConditions.length > 0 ? <p className="small"><strong>Long-term conditions:</strong> {patient.chronicConditions.join(", ")}</p> : null}
      {patient.currentMedications ? <p className="small"><strong>Current medicines:</strong> {patient.currentMedications}</p> : null}

      {appointment ? (
        <p className="small muted">
          Visit: {appointment.type === "walk_in" ? "walk-in" : `booked ${appointment.time}`}
          {appointment.token ? `, token #${appointment.token}` : ""}
          {appointment.reason ? `, ${appointment.reason}` : ""}
        </p>
      ) : null}

      <Link href={`/dashboard/patients/${patient.id}`} className="btn-link" target="_blank" rel="noopener noreferrer">Open full patient record</Link>
    </div>
  );
}
