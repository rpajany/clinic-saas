"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// Clinic registration form. Creates the clinic, its Main Branch and the admin account.
export default function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const form = new FormData(event.currentTarget);
    if (form.get("password") !== form.get("confirm")) {
      setError("The two passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/auth/register-clinic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clinicName: form.get("clinicName"),
          adminName: form.get("adminName"),
          email: form.get("email"),
          phone: form.get("phone"),
          password: form.get("password"),
        }),
      });
      const result = await response.json();

      if (!result.success) {
        setError(result.error || "Registration failed.");
        setBusy(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="form" noValidate>
      <div className="field">
        <label htmlFor="clinicName">Clinic name</label>
        <input id="clinicName" name="clinicName" type="text" autoComplete="organization" required />
      </div>
      <div className="field">
        <label htmlFor="adminName">Your full name</label>
        <input id="adminName" name="adminName" type="text" autoComplete="name" required />
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div className="field">
          <label htmlFor="phone">Phone (optional)</label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" />
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="new-password" required />
        </div>
        <div className="field">
          <label htmlFor="confirm">Confirm password</label>
          <input id="confirm" name="confirm" type="password" autoComplete="new-password" required />
        </div>
      </div>
      <p className="muted small">Use 8 or more characters with at least one letter and one number.</p>
      <p className="form-error" role="alert" aria-live="polite">{error}</p>
      <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
        {busy ? "Creating account…" : "Create clinic account"}
      </button>
    </form>
  );
}
