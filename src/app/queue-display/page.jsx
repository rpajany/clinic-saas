import { redirect } from "next/navigation";
import AutoRefresh from "@/components/appointments/AutoRefresh";
import { getCurrentUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { getQueue } from "@/lib/appointments/queries";

export const metadata = { title: "Waiting room" };
export const dynamic = "force-dynamic";

/**
 * Screen for a TV in the waiting room: for each doctor, the token being served and the next tokens.
 * It shows token numbers only, never patient names. Sign in on the TV's browser and keep this page open.
 * It lives outside /dashboard so it has no menu, but it still needs a signed-in user with appointment access.
 */
export default async function QueueDisplayPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/queue-display");
  if (user.mustChangePassword) redirect("/dashboard/account");
  if (!can(user.role, "appointments:view")) redirect("/dashboard");

  if (user.subscription?.isBlocked) {
    return <main className="tv"><p className="tv-message">The subscription has expired. Please contact support.</p></main>;
  }

  const queue = await getQueue(user);

  return (
    <main className="tv">
      <AutoRefresh seconds={10} />
      <header className="tv-head">
        <h1>{queue.branchName || "Waiting room"}</h1>
        <p>Please wait for your token number</p>
      </header>

      {queue.doctors.length === 0 ? (
        <p className="tv-message">No doctors are available today.</p>
      ) : (
        <div className="tv-grid">
          {queue.doctors.map((d) => (
            <section key={d.id} className="tv-card">
              <h2>{d.name}</h2>
              {d.specialty ? <p className="tv-sub">{d.specialty}</p> : null}
              <p className="tv-label">Now serving</p>
              <p className="tv-token">{d.serving?.token ? `#${d.serving.token}` : "-"}</p>
              <p className="tv-label">Next</p>
              <p className="tv-next">{d.waiting.slice(0, 4).map((a) => `#${a.token}`).join("   ") || "-"}</p>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
