import Link from "next/link";
import PageHeader from "@/components/ui/PageHeader";
import { StateBadge } from "@/components/ui/StatusBadge";
import { requirePermission } from "@/lib/auth/guards";
import { listConsultations } from "@/lib/consultations/queries";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Consultations" };
export const dynamic = "force-dynamic";

// Consultation records: finalized ones, plus your own drafts. Doctors see their own by default.
export default async function ConsultationsPage({ searchParams }) {
  const user = await requirePermission("consultations:view");
  const { q = "", status = "", mine, page = "1" } = await searchParams;
  const query = String(q).slice(0, 80);
  const statusFilter = status === "draft" || status === "finalized" ? status : "";
  const onlyMine = mine === undefined ? user.role === "doctor" : mine === "1";

  const result = await listConsultations(user, { q: query, status: statusFilter, mine: onlyMine, page });

  const pageLink = (n) => {
    const p = new URLSearchParams();
    if (query) p.set("q", query);
    if (statusFilter) p.set("status", statusFilter);
    p.set("mine", onlyMine ? "1" : "0");
    if (n > 1) p.set("page", String(n));
    return `/dashboard/consultations?${p}`;
  };

  return (
    <>
      <PageHeader title="Consultations" description="Visit records. Drafts are visible only to the doctor who is writing them." />

      <form method="get" className="filters">
        <input type="search" name="q" defaultValue={query} placeholder="Search by patient name, number or phone" aria-label="Search" />
        <select name="status" defaultValue={statusFilter} aria-label="Status">
          <option value="">Drafts and finalized</option>
          <option value="draft">Drafts only</option>
          <option value="finalized">Finalized only</option>
        </select>
        <select name="mine" defaultValue={onlyMine ? "1" : "0"} aria-label="Whose">
          <option value="1">My consultations</option>
          <option value="0">Everyone's</option>
        </select>
        <button type="submit" className="btn btn-ghost">Filter</button>
      </form>

      <section className="panel">
        {result.consultations.length === 0 ? <p className="muted">No consultations found.</p> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Date</th><th>Patient</th><th>Doctor</th><th>Complaint / diagnosis</th><th>Status</th></tr></thead>
              <tbody>
                {result.consultations.map((c) => (
                  <tr key={c.id}>
                    <td><Link href={`/dashboard/consultations/${c.id}`} className="table-link">{formatDate(c.date)}</Link></td>
                    <td>{c.patientName}<small className="muted block">{c.patientNumber}</small></td>
                    <td>{c.doctorName}</td>
                    <td>{c.diagnoses.length ? c.diagnoses.join(", ") : c.complaint || "-"}</td>
                    <td><StateBadge status={c.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="pagination">
          <span className="muted small">{result.total} consultation{result.total === 1 ? "" : "s"}, page {result.page} of {result.pageCount}</span>
          <span>
            {result.page > 1 ? <Link className="btn btn-ghost btn-small" href={pageLink(result.page - 1)}>Previous</Link> : null}
            {result.page < result.pageCount ? <Link className="btn btn-ghost btn-small" href={pageLink(result.page + 1)}>Next</Link> : null}
          </span>
        </div>
      </section>
    </>
  );
}
