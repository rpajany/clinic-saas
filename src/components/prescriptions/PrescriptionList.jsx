import Link from "next/link";
import { StateBadge } from "@/components/ui/StatusBadge";
import { formatDateShort } from "@/lib/prescriptions/text";

// Short list of prescriptions (used on the consultation page).
export default function PrescriptionList({ items, canCreate, consultationId }) {
  return (
    <div>
      {items.length === 0 ? <p className="muted small">No prescriptions for this visit yet.</p> : (
        <ul className="prev-list">
          {items.map((r) => (
            <li key={r.id}>
              <Link href={`/dashboard/prescriptions/${r.id}`} className="table-link">{r.number || "Draft"}</Link>{" "}
              <StateBadge status={r.status} />
              <small className="block">{r.medicines || "No medicines"}</small>
              {r.date ? <small className="muted block">{formatDateShort(r.date)}</small> : null}
            </li>
          ))}
        </ul>
      )}
      {canCreate ? <Link href={`/dashboard/prescriptions/new?consultationId=${consultationId}`} className="btn btn-primary btn-small">New prescription</Link> : null}
    </div>
  );
}
