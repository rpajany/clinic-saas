import { formatDateShort, itemParts } from "@/lib/prescriptions/text";

// The prescription as it is printed. The browser draws every script (Tamil, Arabic, ...), so this is the
// version to print for patients whose names are not in Latin letters. Details come from the snapshot
// saved when the prescription was issued, so this always matches the original.
export default function PrescriptionSheet({ rx, paper = "a4" }) {
  const s = rx.snapshot;
  const c = s.clinic || {};
  const p = s.patient || {};
  const d = s.doctor || {};
  const ageSex = [p.ageText && p.ageText !== "-" ? p.ageText : "", p.gender && p.gender !== "unknown" ? p.gender : ""].filter(Boolean).join(" / ");
  const contact = [c.phone && `Tel: ${c.phone}`, c.email && `Email: ${c.email}`, c.registrationNumber && `Reg. No: ${c.registrationNumber}`].filter(Boolean).join("   |   ");

  return (
    <article className={`rxs rxs-${paper} ${rx.status === "cancelled" ? "rxs-cancelled" : ""}`}>
      {s.print?.header === "blank" ? (
        <div className="rxs-letterhead-space" aria-hidden="true" />
      ) : (
        <header className="rxs-head">
          <h2>{c.name}</h2>
          {s.branch?.name && s.branch.name !== c.name ? <strong>{s.branch.name}</strong> : null}
          {(c.addressLines || []).map((l) => <span key={l}>{l}</span>)}
          {contact ? <span>{contact}</span> : null}
        </header>
      )}

      <div className="rxs-title">
        <strong>PRESCRIPTION</strong>
        <div><strong>No. {rx.number}</strong><br /><span>Date: {formatDateShort(rx.date)}</span></div>
      </div>

      {rx.status === "cancelled" ? <p className="rxs-cancel-note">CANCELLED{rx.cancelReason ? `: ${rx.cancelReason}` : ""}</p> : null}

      <div className="rxs-info">
        <div><small>Patient</small>{p.name}{p.patientNumber ? ` (${p.patientNumber})` : ""}</div>
        <div><small>Age / sex</small>{ageSex || "-"}</div>
        <div><small>Phone</small>{p.phone || "-"}</div>
        <div><small>Doctor</small>{d.name}{d.qualifications ? `, ${d.qualifications}` : ""}</div>
        <div><small>Reg. No.</small>{d.registrationNumber || "-"}</div>
        <div><small>Weight</small>{s.weightKg ? `${s.weightKg} kg` : "-"}</div>
      </div>

      {(s.allergies || []).length > 0 ? <p className="rxs-allergy">Allergies: {s.allergies.join(", ")}</p> : <p className="rxs-muted">Allergies: none recorded</p>}
      {(s.diagnoses || []).length > 0 ? <p>Diagnosis: {s.diagnoses.join("; ")}</p> : null}

      <div className="rxs-symbol">Rx</div>
      <table className="rxs-table">
        <thead><tr><th>#</th><th>Medicine</th><th>Dose</th><th>How often</th><th>For</th><th>Instructions</th></tr></thead>
        <tbody>
          {rx.items.map((item, i) => {
            const part = itemParts(item);
            return (
              <tr key={i}>
                <td>{i + 1}</td>
                <td><strong>{part.name}</strong>{part.form ? <small>{part.form}</small> : null}</td>
                <td>{part.dose}</td>
                <td>{part.frequency}</td>
                <td>{part.duration}</td>
                <td>{part.instructions}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {rx.notes ? <div className="rxs-block"><small>Advice</small><p>{rx.notes}</p></div> : null}
      {rx.followUp ? <div className="rxs-block"><small>Follow-up</small><p>{formatDateShort(rx.followUp.date)}{rx.followUp.note ? ` - ${rx.followUp.note}` : ""}</p></div> : null}

      <div className="rxs-sign"><span /><strong>{d.name}</strong><small>Doctor&apos;s signature</small></div>
      {s.print?.footer ? <footer className="rxs-footer">{s.print.footer}</footer> : null}
    </article>
  );
}
