"use client";

// The extra questions of a specialty template. values is an object keyed by the field key.
export default function TemplateFields({ fields, values, onChange, disabled }) {
  if (!fields || fields.length === 0) return <p className="muted small">This template has no extra fields.</p>;

  return (
    <div className="template-fields">
      {fields.map((f) => {
        const id = `tf_${f.key}`;
        const value = values[f.key] ?? (f.type === "checkbox" ? false : "");

        if (f.type === "checkbox") {
          return (
            <label key={f.key} className="check template-check">
              <input type="checkbox" checked={value === true} disabled={disabled} onChange={(e) => onChange(f.key, e.target.checked)} />
              {f.label}
            </label>
          );
        }
        return (
          <div key={f.key} className={`field ${f.type === "textarea" ? "field-wide" : ""}`}>
            <label htmlFor={id}>{f.label}{f.unit ? ` (${f.unit})` : ""}</label>
            {f.type === "textarea" ? (
              <textarea id={id} rows={2} maxLength={1000} value={value} disabled={disabled} onChange={(e) => onChange(f.key, e.target.value)} />
            ) : f.type === "select" ? (
              <select id={id} value={value} disabled={disabled} onChange={(e) => onChange(f.key, e.target.value)}>
                <option value="">Not recorded</option>
                {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            ) : (
              <input id={id} type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"} step={f.type === "number" ? "any" : undefined} maxLength={200} value={value} disabled={disabled} onChange={(e) => onChange(f.key, e.target.value)} />
            )}
          </div>
        );
      })}
    </div>
  );
}
