import Link from "next/link";
import { redirect } from "next/navigation";
import AuthCard from "@/components/auth/AuthCard";
import RegisterForm from "@/components/auth/RegisterForm";
import { getCurrentUser } from "@/lib/auth/session";
import { env } from "@/config/env";

export const metadata = { title: "Register your clinic" };
export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  let user = null;
  try {
    user = await getCurrentUser();
  } catch {}
  if (user) redirect("/dashboard");

  return (
    <AuthCard
      appName={env.appName}
      title="Register your clinic"
      subtitle="Create your clinic and the first admin account. You can add branches and staff afterwards."
      footer={<>Already registered? <Link href="/login">Sign in</Link></>}
    >
      <RegisterForm />
    </AuthCard>
  );
}
