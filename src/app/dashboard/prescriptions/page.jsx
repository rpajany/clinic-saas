import Link from "next/link";
import PageHeader from "@/components/ui/PageHeader";
import { StateBadge } from "@/components/ui/StatusBadge";
import { requirePermission } from "@/lib/auth/guards";
import { listPrescriptions } from "@/lib/prescriptions/queries";
import { formatDateShort } from "@/lib/prescriptions/text";

export const metadata = { title: "Prescriptions" };
export const dynamic = "force-dynamic";

// Prescriptions: issued ones, plus your own drafts. Doctors see their own by default.
export default async function PrescriptionsPage({ searchParams }) {
  const user = await requirePermission("prescriptions:view");
  const { q = "", status = "", mine, page = "1" } = await searchParams;
  const query = String(q).slice(0, 80);
  const statusFilter = ["draft", "issued", "cancelled"].includes(status) ? status : "";
  const onlyMine = mine === undefined ? user.role === "doctor" : mine === "1";
  const result = await listPrescriptions(user, { q: query, status: statusFilter, mine: onlyMine, page });

  const pageLink = (n) => {
    const p = new URLSearchParams();
    if (query) p.set("q", query);
    if (statusFilter) p.set("status", statusFilter);
    p.set("mine", onlyMine ? "1" : "0");
    if (n > 1) p.set("page", String(n));
    return `/dashboard/prescriptions?${p}`;
  };

  return (
    <>
      <PageHeader title="Prescriptions" description="Write a prescription from a consultation. Drafts are visible only to the doctor writing them." />
      <form method="get" className="filters">
        <input type="search" name="q" defaultValue={query} placeholder="Search by patient name, number or phone" aria-label="Search" />
        <select name="status" defaultValue={statusFilter} aria-label="Status">
          <option value="">All</option>
          <option value="draft">Drafts</option>
          <option value="issued">Issued</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select name="mine" defaultValue={onlyMine ? "1" : "0"} aria-label="Whose">
          <option value="1">My prescriptions</option>
          <option value="0">Everyone&apos;s</option>
        </select>
        <button type="submit" className="btn btn-ghost">Filter</button>
      </form>

      <section className="panel">
        {result.prescriptions.length === 0 ? <p className="muted">No prescriptions found.</p> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Number</th><th>Date</th><th>Patient</th><th>Medicines</th><th>Doctor</th><th>Status</th></tr></thead>
              <tbody>
                {result.prescriptions.map((r) => (
                  <tr key={r.id}>
                    <td><Link href={`/dashboard/prescriptions/${r.id}`} className="table-link">{r.number || "Draft"}</Link></td>
                    <td>{formatDateShort(r.date) || "-"}</td>
                    <td>{r.patientName}<small className="muted block">{r.patientNumber}</small></td>
                    <td>{r.medicines || "-"}</td>
                    <td>{r.doctorName}</td>
                    <td><StateBadge status={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="pagination">
          <span className="muted small">{result.total} prescription{result.total === 1 ? "" : "s"}, page {result.page} of {result.pageCount}</span>
          <span>
            {result.page > 1 ? <Link className="btn btn-ghost btn-small" href={pageLink(result.page - 1)}>Previous</Link> : null}
            {result.page < result.pageCount ? <Link className="btn btn-ghost btn-small" href={pageLink(result.page + 1)}>Next</Link> : null}
          </span>
        </div>
      </section>
    </>
  );
}
