import Link from "next/link";
import { notFound } from "next/navigation";
import PageHeader from "@/components/ui/PageHeader";
import { StateBadge } from "@/components/ui/StatusBadge";
import ClinicStatusButton from "@/components/platform/ClinicStatusButton";
import SubscriptionForm from "@/components/platform/SubscriptionForm";
import LicensePanel from "@/components/platform/LicensePanel";
import { requirePlatformAdmin } from "@/lib/auth/guards";
import { getClinicDetail } from "@/lib/platform/queries";
import { formatDate } from "@/lib/format";
import { ROLE_LABELS } from "@/config/constants";

export const metadata = { title: "Clinic" };
export const dynamic = "force-dynamic";

// Super Admin: one clinic - status, subscription, license keys and users.
export default async function ClinicDetailPage({ params }) {
  await requirePlatformAdmin();
  const { id } = await params;
  const detail = await getClinicDetail(id);
  if (!detail) notFound();

  const { clinic, current, history, licenses, users, branchCount, plans } = detail;
  const canIssue = Boolean(current) && !current.isBlocked;

  return (
    <>
      <p className="breadcrumb"><Link href="/dashboard/clinics">Clinics</Link> / {clinic.name}</p>
      <PageHeader title={clinic.name} description={`Registered ${formatDate(clinic.createdAt)}`}>
        <ClinicStatusButton clinicId={clinic.id} status={clinic.status} clinicName={clinic.name} />
      </PageHeader>

      <section className="panel">
        <h2>Clinic</h2>
        <dl className="status-grid">
          <div className="status-item"><dt>Status</dt><dd><StateBadge status={clinic.status} /></dd></div>
          <div className="status-item"><dt>Email</dt><dd>{clinic.email || "-"}</dd></div>
          <div className="status-item"><dt>Phone</dt><dd>{clinic.phone || "-"}</dd></div>
          <div className="status-item"><dt>Branches</dt><dd>{branchCount}</dd></div>
          <div className="status-item"><dt>Users</dt><dd>{users.length}</dd></div>
        </dl>
      </section>

      <section className="panel">
        <h2>Subscription</h2>
        {current ? (
          <dl className="status-grid">
            <div className="status-item"><dt>Plan</dt><dd>{current.planName}</dd></div>
            <div className="status-item"><dt>Status</dt><dd><StateBadge status={current.status} /></dd></div>
            <div className="status-item"><dt>Ends</dt><dd>{formatDate(current.endsAt)}</dd></div>
            <div className="status-item"><dt>Days left</dt><dd>{current.daysLeft > 0 ? current.daysLeft : 0}</dd></div>
            <div className="status-item"><dt>Limits</dt><dd>{current.limits.maxBranches} branches, {current.limits.maxUsers} users</dd></div>
          </dl>
        ) : (
          <p className="muted">No subscription yet. This clinic was created before V3. It gets a free trial the first time one of its users signs in, or you can assign a plan below.</p>
        )}
        <h3>Assign or extend</h3>
        <SubscriptionForm clinicId={clinic.id} plans={plans} canCancel={Boolean(current) && current.status !== "cancelled"} />
      </section>

      {history.length > 1 ? (
        <section className="panel">
          <h2>Subscription history</h2>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Plan</th><th>Status</th><th>Started</th><th>Ends</th><th>Billing</th></tr></thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id}>
                    <td>{h.planName}</td>
                    <td><StateBadge status={h.status} /></td>
                    <td>{formatDate(h.startsAt)}</td>
                    <td>{formatDate(h.endsAt)}</td>
                    <td>{h.billingCycle}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <section className="panel">
        <h2>License keys</h2>
        <LicensePanel clinicId={clinic.id} licenses={licenses} canIssue={canIssue} />
      </section>

      <section className="panel">
        <h2>Users</h2>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Last sign in</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td>{u.name}{u.isActive ? "" : " (inactive)"}</td>
                  <td>{u.email}</td>
                  <td>{ROLE_LABELS[u.role] || u.role}</td>
                  <td>{formatDate(u.lastLoginAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
