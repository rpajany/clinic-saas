import Link from "next/link";
import { redirect } from "next/navigation";
import AuthCard from "@/components/auth/AuthCard";
import LoginForm from "@/components/auth/LoginForm";
import { getCurrentUser } from "@/lib/auth/session";
import { env } from "@/config/env";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }) {
  // Already signed in? Go straight to the dashboard.
  // If the database is unreachable we still show the form (the API will explain).
  let user = null;
  try {
    user = await getCurrentUser();
  } catch {}
  if (user) redirect("/dashboard");

  // Only allow redirecting back to our own dashboard pages or the waiting-room screen
  // (prevents "open redirect" tricks).
  const { next } = await searchParams;
  const allowed = typeof next === "string" && (next.startsWith("/dashboard") || next === "/queue-display" || next.startsWith("/print/"));
  const nextPath = allowed ? next : "/dashboard";

  return (
    <AuthCard
      appName={env.appName}
      title="Sign in"
      subtitle="Use the email and password for your clinic account."
      footer={<>New clinic? <Link href="/register">Register your clinic</Link></>}
    >
      <LoginForm nextPath={nextPath} />
    </AuthCard>
  );
}
