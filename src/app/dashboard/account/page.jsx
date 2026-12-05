import { redirect } from "next/navigation";
import PageHeader from "@/components/ui/PageHeader";
import AccountForms from "@/components/account/AccountForms";
import { getCurrentUser } from "@/lib/auth/session";
import { ROLE_LABELS } from "@/config/constants";

export const metadata = { title: "My account" };
export const dynamic = "force-dynamic";

// Everyone can open this page. A user with a temporary password is sent here and can see nothing else
// until they choose a new password.
export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const info = [
    { label: "Email", value: user.email },
    { label: "Role", value: ROLE_LABELS[user.role] || user.role },
    { label: "Clinic", value: user.clinicName || "Whole platform" },
  ];

  return (
    <>
      <PageHeader title="My account" description="Your sign-in details." />
      {user.mustChangePassword ? (
        <div className="banner banner-warn" role="status">
          <strong>Choose a new password to continue.</strong> You signed in with a temporary password.
        </div>
      ) : null}

      <section className="panel">
        <h2>Sign-in details</h2>
        <dl className="status-grid">
          {info.map((i) => (
            <div key={i.label} className="status-item"><dt>{i.label}</dt><dd>{i.value}</dd></div>
          ))}
        </dl>
      </section>

      <AccountForms name={user.name} mustChangePassword={user.mustChangePassword} />
    </>
  );
}
