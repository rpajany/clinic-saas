import Link from "next/link";
import { env } from "@/config/env";
import { APP_VERSION } from "@/config/version";

// Public home page.
export default function HomePage() {
  return (
    <main className="home">
      <div className="home-inner">
        <p className="home-version">Version {APP_VERSION}</p>
        <h1>{env.appName}</h1>
        <p className="home-lead">
          One platform for every clinic and every branch. Patients, appointments,
          consultations and billing, kept separate for each clinic.
        </p>
        <div className="home-actions">
          <Link href="/login" className="btn btn-primary">Sign in</Link>
          <Link href="/register" className="btn btn-ghost">Register your clinic</Link>
        </div>
        <p className="home-note">
          <Link href="/api/health">Check system health</Link>
        </p>
      </div>
    </main>
  );
}
