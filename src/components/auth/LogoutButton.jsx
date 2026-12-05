"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// Signs the user out and returns to the sign in page.
export default function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    setBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  return (
    <button type="button" className="btn-link" onClick={handleClick} disabled={busy}>
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}
