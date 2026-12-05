import Link from "next/link";
import PageHeader from "@/components/ui/PageHeader";
import { StateBadge } from "@/components/ui/StatusBadge";
import { requirePermission } from "@/lib/auth/guards";
import { can } from "@/lib/auth/permissions";
import { listPatients } from "@/lib/patients/queries";
import { formatAge, fullName } from "@/lib/patients/utils";
import { formatDate } from "@/lib/format";
import { GENDERS } from "@/config/patient-options";

export const metadata = { title: "Patients" };
export const dynamic = "force-dynamic";

const GENDER_LABEL = Object.fromEntries(GENDERS.map((g) => [g.value, g.label]));

// Patient list with search, active/archived filter and pages.
export default async function PatientsPage({ searchParams }) {
  const user = await requirePermission("patients:view");
  const { q = "", status = "active", page = "1" } = await searchParams;
  const query = String(q).slice(0, 80);
  const filter = ["active", "archived", "all"].includes(status) ? status : "active";

  const result = await listPatients(user, { q: query, status: filter, page });

  // Links for Previous / Next keep the search and filter.
  const pageLink = (n) => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (filter !== "active") params.set("status", filter);
    if (n > 1) params.set("page", String(n));
    const text = params.toString();
    return `/dashboard/patients${text ? `?${text}` : ""}`;
  };

  return (
    <>
      <PageHeader title="Patients" description="Everyone registered at your clinic, across all branches.">
        {can(user.role, "patients:create") ? <Link href="/dashboard/patients/new" className="btn btn-primary">Register patient</Link> : null}
      </PageHeader>

      <form method="get" className="filters">
        <input type="search" name="q" defaultValue={query} placeholder="Search by name, patient number or phone" aria-label="Search patients" />
        <select name="status" defaultValue={filter} aria-label="Show">
          <option value="active">Active patients</option>
          <option value="archived">Archived</option>
          <option value="all">All</option>
        </select>
        <button type="submit" className="btn btn-ghost">Search</button>
      </form>

      <section className="panel">
        {result.patients.length === 0 ? (
          <p className="muted">{query ? "No patients match your search." : "No patients yet."}</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Number</th><th>Name</th><th>Age</th><th>Gender</th><th>Phone</th><th>Registered</th></tr></thead>
              <tbody>
                {result.patients.map((p) => (
                  <tr key={p.id}>
                    <td><code>{p.patientNumber}</code></td>
                    <td>
                      <Link href={`/dashboard/patients/${p.id}`} className="table-link">{fullName(p)}</Link>
                      {!p.isActive ? <> <StateBadge status="cancelled" /></> : null}
                    </td>
                    <td>{formatAge(p.dateOfBirth)}</td>
                    <td>{GENDER_LABEL[p.gender] || "-"}</td>
                    <td>{p.phone || "-"}</td>
                    <td>{formatDate(p.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="pagination">
          <span className="muted small">{result.total} patient{result.total === 1 ? "" : "s"}, page {result.page} of {result.pageCount}</span>
          <span>
            {result.page > 1 ? <Link className="btn btn-ghost btn-small" href={pageLink(result.page - 1)}>Previous</Link> : null}
            {result.page < result.pageCount ? <Link className="btn btn-ghost btn-small" href={pageLink(result.page + 1)}>Next</Link> : null}
          </span>
        </div>
      </section>
    </>
  );
}
