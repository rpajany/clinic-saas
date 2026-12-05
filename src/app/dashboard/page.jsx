import { redirect } from "next/navigation";
import Link from "next/link";
import PageHeader from "@/components/ui/PageHeader";
import StatusBadge, { StateBadge } from "@/components/ui/StatusBadge";
import { ROADMAP } from "@/config/roadmap";
import { ROLE_LABELS } from "@/config/constants";
import { env } from "@/config/env";
import { APP_VERSION } from "@/config/version";
import { getCurrentUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { getPlatformStats } from "@/lib/subscription/service";
import { getPatientStats } from "@/lib/patients/queries";
import { getTodayStats } from "@/lib/appointments/queries";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Dashboard" };
// Read settings on each request so the page reflects your current .env.
export const dynamic = "force-dynamic";

// Dashboard: account, subscription (clinic users) or platform numbers (Super Admin),
// system status and the development roadmap.
// Real clinic numbers (patients today, revenue...) arrive in later versions.
export default async function DashboardPage() {
  const user = await getCurrentUser(); // the layout already made sure this exists
  if (user.mustChangePassword) redirect("/dashboard/account");
  const isPlatformAdmin = can(user.role, "platform:manage");
  const stats = isPlatformAdmin ? await getPlatformStats() : null;
  const patientStats = can(user.role, "patients:view") ? await getPatientStats(user) : null;
  const todayStats = can(user.role, "appointments:view") ? await getTodayStats(user) : null;
  const sub = user.subscription;

  const databaseConfigured = Boolean(env.mongoUri);
  const jwtConfigured = Boolean(env.jwtSecret) && !env.jwtSecret.startsWith("change-this");

  const account = [
    { label: "Name", value: user.name },
    { label: "Email", value: user.email },
    { label: "Role", value: ROLE_LABELS[user.role] || user.role },
    { label: "Clinic", value: user.clinicName || "Whole platform" },
    ...(user.clinicId
      ? [{ label: "Working branch", value: user.branches.find((b) => b.id === user.currentBranchId)?.name || "No branch assigned" }]
      : []),
  ];

  const checks = [
    { label: "Version", value: APP_VERSION },
    { label: "Deployment mode", value: env.deploymentMode === "local" ? "Local install" : "Cloud" },
    { label: "Database settings", value: databaseConfigured ? "Configured" : "Missing MONGODB_URI", ok: databaseConfigured },
    { label: "Login secret", value: jwtConfigured ? "Configured" : "Set JWT_SECRET", ok: jwtConfigured },
  ];

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Clinic features are added version by version. Your account and system status are below."
      />

      {stats ? (
        <section className="panel">
          <h2>Platform overview</h2>
          <dl className="status-grid">
            <div className="status-item"><dt>Clinics</dt><dd>{stats.totalClinics}</dd></div>
            <div className="status-item"><dt>Paid subscriptions</dt><dd>{stats.activeSubscriptions}</dd></div>
            <div className="status-item"><dt>On trial</dt><dd>{stats.trials}</dd></div>
            <div className="status-item"><dt>Ending within 7 days</dt><dd className={stats.expiringSoon ? "text-warn" : ""}>{stats.expiringSoon}</dd></div>
            <div className="status-item"><dt>Expired or cancelled</dt><dd className={stats.expired ? "text-warn" : ""}>{stats.expired}</dd></div>
            <div className="status-item"><dt>Suspended clinics</dt><dd>{stats.suspendedClinics}</dd></div>
          </dl>
        </section>
      ) : null}

      {todayStats ? (
        <section className="panel">
          <h2>Today{todayStats.branchName ? ` at ${todayStats.branchName}` : ""}</h2>
          <dl className="status-grid">
            <div className="status-item"><dt>Appointments</dt><dd>{todayStats.total}</dd></div>
            <div className="status-item"><dt>Waiting</dt><dd>{todayStats.waiting}</dd></div>
            <div className="status-item"><dt>With the doctor</dt><dd>{todayStats.withDoctor}</dd></div>
            <div className="status-item"><dt>Completed</dt><dd>{todayStats.completed}</dd></div>
            {todayStats.myDrafts > 0 ? (
              <div className="status-item">
                <dt>Unfinished consultations</dt>
                <dd className="text-warn"><Link href="/dashboard/consultations?status=draft&mine=1" className="table-link">{todayStats.myDrafts}</Link></dd>
              </div>
            ) : null}
          </dl>
        </section>
      ) : null}

      {patientStats ? (
        <section className="panel">
          <h2>Patients</h2>
          <dl className="status-grid">
            <div className="status-item"><dt>Registered patients</dt><dd>{patientStats.total}</dd></div>
            <div className="status-item"><dt>Registered today</dt><dd>{patientStats.today}</dd></div>
          </dl>
        </section>
      ) : null}

      <section className="panel">
        <h2>Your account</h2>
        <dl className="status-grid">
          {account.map((a) => (
            <div key={a.label} className="status-item">
              <dt>{a.label}</dt>
              <dd>{a.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {sub ? (
        <section className="panel">
          <h2>Subscription</h2>
          <dl className="status-grid">
            <div className="status-item"><dt>Plan</dt><dd>{sub.planName}</dd></div>
            <div className="status-item"><dt>Status</dt><dd><StateBadge status={sub.status} /></dd></div>
            <div className="status-item"><dt>Ends</dt><dd>{formatDate(sub.endsAt)}</dd></div>
            <div className="status-item"><dt>Limits</dt><dd>{sub.limits.maxBranches} branches, {sub.limits.maxUsers} users</dd></div>
          </dl>
        </section>
      ) : null}

      <section className="panel">
        <h2>System status</h2>
        <dl className="status-grid">
          {checks.map((c) => (
            <div key={c.label} className="status-item">
              <dt>{c.label}</dt>
              <dd className={c.ok === false ? "text-warn" : ""}>{c.value}</dd>
            </div>
          ))}
        </dl>
        <p className="muted small">
          Open <code>/api/health</code> to test the live database connection.
        </p>
      </section>

      <section className="panel">
        <h2>Development roadmap</h2>
        <ol className="roadmap">
          {ROADMAP.map((item) => (
            <li key={item.version} className="roadmap-row">
              <span className="roadmap-version">{item.version}</span>
              <span className="roadmap-title">{item.title}</span>
              <StatusBadge tone={item.status === "done" ? "done" : "planned"}>
                {item.status === "done" ? "Done" : "Planned"}
              </StatusBadge>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
