import { DIAGNOSIS_KINDS } from "@/config/consultation-options";
import { VITAL_FIELDS } from "@/lib/consultations/vitals";
import { displayValue } from "@/lib/consultations/templates";
import { formatDate, formatDateTime, formatLongDate } from "@/lib/format";

const KIND_LABEL = Object.fromEntries(DIAGNOSIS_KINDS.map((k) => [k.value, k.label]));

// A finalized consultation, read-only. Nothing here can be edited.
export default function ConsultationRecord({ consultation: c, timezone }) {
  const recorded = VITAL_FIELDS.filter((f) => c.vitals[f.key] !== null);
  const bp = c.vitals.bpSystolic !== null ? `${c.vitals.bpSystolic}/${c.vitals.bpDiastolic} mmHg` : null;
  const blocks = [
    ["Presenting complaint", c.complaint],
    ["History of the illness", c.historyOfIllness],
    ["Examination findings", c.examination],
  ].filter(([, text]) => text);

  return (
    <>
      <section className="panel">
        <h2>Vital signs</h2>
        {recorded.length === 0 ? <p className="muted">Not recorded.</p> : (
          <dl className="status-grid">
            {bp ? <div className="status-item"><dt>Blood pressure</dt><dd>{bp}</dd></div> : null}
            {recorded.filter((f) => f.key !== "bpSystolic" && f.key !== "bpDiastolic").map((f) => (
              <div key={f.key} className="status-item"><dt>{f.label}</dt><dd>{c.vitals[f.key]} {f.unit}</dd></div>
            ))}
            {c.vitals.bmi !== null ? <div className="status-item"><dt>BMI</dt><dd>{c.vitals.bmi}</dd></div> : null}
          </dl>
        )}
        {c.vitals.notes ? <p className="note-text">{c.vitals.notes}</p> : null}
      </section>

      {blocks.length > 0 ? (
        <section className="panel">
          <h2>Complaint and examination</h2>
          {blocks.map(([label, text]) => <div key={label} className="record-block"><h3>{label}</h3><p>{text}</p></div>)}
        </section>
      ) : null}

      {c.template.name && c.template.fields.length > 0 ? (
        <section className="panel">
          <h2>{c.template.name}</h2>
          <dl className="status-grid">
            {c.template.fields.map((f) => (
              <div key={f.key} className="status-item"><dt>{f.label}</dt><dd className="pre-wrap">{displayValue(f, c.templateValues[f.key])}</dd></div>
            ))}
          </dl>
        </section>
      ) : null}

      <section className="panel">
        <h2>Diagnosis</h2>
        {c.diagnoses.length === 0 ? <p className="muted">None recorded.</p> : (
          <ul className="dx-view">
            {c.diagnoses.map((d, i) => (
              <li key={i}><strong>{d.name}</strong>{d.code ? <> <code>{d.code}</code></> : null} <small className="muted">{KIND_LABEL[d.kind]}</small></li>
            ))}
          </ul>
        )}
      </section>

      {c.plan || c.advice || c.followUpDate ? (
        <section className="panel">
          <h2>Plan and advice</h2>
          {c.plan ? <div className="record-block"><h3>Treatment plan</h3><p>{c.plan}</p></div> : null}
          {c.advice ? <div className="record-block"><h3>Advice to the patient</h3><p>{c.advice}</p></div> : null}
          {c.followUpDate ? <div className="record-block"><h3>Follow-up</h3><p>{formatLongDate(c.followUpDate)}{c.followUpNote ? `: ${c.followUpNote}` : ""}</p></div> : null}
        </section>
      ) : null}

      <section className="panel">
        <h2>Notes added later</h2>
        {c.addenda.length === 0 ? <p className="muted small">None.</p> : (
          <ul className="addenda">
            {c.addenda.map((a, i) => (
              <li key={i}><p>{a.text}</p><small className="muted">{a.byName}, {formatDateTime(a.at, timezone)}</small></li>
            ))}
          </ul>
        )}
        <p className="muted small">Finalized {formatDateTime(c.finalizedAt, timezone)} by Dr. {c.doctorName}. The record above is locked and cannot be changed.</p>
      </section>
    </>
  );
}
