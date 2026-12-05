import Link from "next/link";
import PageHeader from "@/components/ui/PageHeader";
import { StateBadge } from "@/components/ui/StatusBadge";
import { requirePlatformAdmin } from "@/lib/auth/guards";
import { listClinics } from "@/lib/platform/queries";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Clinics" };
export const dynamic = "force-dynamic";

// Super Admin: every registered clinic with its plan and subscription status.
export default async function ClinicsPage({ searchParams }) {
  await requirePlatformAdmin();
  const { q = "", status = "" } = await searchParams;
  const clinics = await listClinics({ q: String(q), status: String(status) });

  return (
    <>
      <PageHeader title="Clinics" description="All clinics registered on the platform. Open a clinic to manage its subscription and licenses." />

      <form method="get" className="filters">
        <input type="search" name="q" defaultValue={q} placeholder="Search by name or email" aria-label="Search clinics" />
        <select name="status" defaultValue={status} aria-label="Filter by status">
          <option value="">All clinics</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
        <button type="submit" className="btn btn-ghost">Filter</button>
      </form>

      <section className="panel">
        {clinics.length === 0 ? (
          <p className="muted">No clinics found.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Clinic</th><th>Plan</th><th>Subscription</th><th>Ends</th><th>Users</th><th>Registered</th></tr>
              </thead>
              <tbody>
                {clinics.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/dashboard/clinics/${c.id}`} className="table-link">{c.name}</Link>
                      {c.status === "suspended" ? <> <StateBadge status="suspended" /></> : null}
                      <small className="muted block">{c.email}</small>
                    </td>
                    <td>{c.planName || "-"}</td>
                    <td><StateBadge status={c.subscriptionStatus} /></td>
                    <td>{formatDate(c.endsAt)}</td>
                    <td>{c.userCount}</td>
                    <td>{formatDate(c.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="muted small">Showing up to the newest 200 clinics.</p>
      </section>
    </>
  );
}
