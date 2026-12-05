"use client"; // forms need the browser

import { useState } from "react";
import { useRouter } from "next/navigation";

// Sign in form. Sends email + password to /api/auth/login.
export default function LoginForm({ nextPath = "/dashboard" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);

    // Read the fields BEFORE waiting for the server.
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      const result = await response.json();

      if (!result.success) {
        setError(result.error || "Sign in failed.");
        setBusy(false);
        return;
      }
      router.push(nextPath);
      router.refresh(); // reload server data so the dashboard knows who signed in
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="form" noValidate>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      <p className="form-error" role="alert" aria-live="polite">{error}</p>
      <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
