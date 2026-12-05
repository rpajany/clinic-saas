"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/client-api";

// "My account": change your name and your password.
export default function AccountForms({ name, mustChangePassword }) {
  const router = useRouter();

  const [displayName, setDisplayName] = useState(name);
  const [nameBusy, setNameBusy] = useState(false);
  const [nameError, setNameError] = useState("");
  const [nameMessage, setNameMessage] = useState("");

  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState("");
  const [pwMessage, setPwMessage] = useState("");

  async function saveName(event) {
    event.preventDefault();
    setNameBusy(true); setNameError(""); setNameMessage("");
    const result = await sendJson("/api/account", "PATCH", { name: displayName });
    setNameBusy(false);
    if (!result.ok) return setNameError(result.error);
    setNameMessage("Name saved.");
    router.refresh();
  }

  async function savePassword(event) {
    event.preventDefault();
    setPwError(""); setPwMessage("");
    if (pw.newPassword !== pw.confirm) return setPwError("The two new passwords do not match.");

    setPwBusy(true);
    const result = await sendJson("/api/account/password", "POST", { currentPassword: pw.currentPassword, newPassword: pw.newPassword });
    setPwBusy(false);
    if (!result.ok) return setPwError(result.error);

    setPw({ currentPassword: "", newPassword: "", confirm: "" });
    setPwMessage("Password changed. Your other devices were signed out.");
    if (mustChangePassword) {
      router.push("/dashboard");
    }
    router.refresh();
  }

  const setPwField = (field) => (e) => setPw((p) => ({ ...p, [field]: e.target.value }));

  return (
    <>
      {!mustChangePassword ? (
        <section className="panel">
          <h2>Your name</h2>
          <form onSubmit={saveName} className="form" noValidate>
            <div className="field">
              <label htmlFor="displayName">Full name</label>
              <input id="displayName" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            </div>
            <p className="form-error" role="alert" aria-live="polite">{nameError}</p>
            {nameMessage ? <p className="form-ok" role="status">{nameMessage}</p> : null}
            <div><button type="submit" className="btn btn-primary" disabled={nameBusy}>{nameBusy ? "Saving…" : "Save name"}</button></div>
          </form>
        </section>
      ) : null}

      <section className="panel">
        <h2>{mustChangePassword ? "Choose a new password" : "Change password"}</h2>
        <form onSubmit={savePassword} className="form" noValidate>
          <div className="field">
            <label htmlFor="currentPassword">{mustChangePassword ? "Temporary password" : "Current password"}</label>
            <input id="currentPassword" type="password" autoComplete="current-password" value={pw.currentPassword} onChange={setPwField("currentPassword")} />
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="newPassword">New password</label>
              <input id="newPassword" type="password" autoComplete="new-password" value={pw.newPassword} onChange={setPwField("newPassword")} />
            </div>
            <div className="field">
              <label htmlFor="confirmPassword">Confirm new password</label>
              <input id="confirmPassword" type="password" autoComplete="new-password" value={pw.confirm} onChange={setPwField("confirm")} />
            </div>
          </div>
          <p className="muted small">Use 8 or more characters with at least one letter and one number.</p>
          <p className="form-error" role="alert" aria-live="polite">{pwError}</p>
          {pwMessage ? <p className="form-ok" role="status">{pwMessage}</p> : null}
          <div><button type="submit" className="btn btn-primary" disabled={pwBusy}>{pwBusy ? "Saving…" : "Change password"}</button></div>
        </form>
      </section>
    </>
  );
}
