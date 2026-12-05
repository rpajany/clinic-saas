"use client";

import Link from "next/link";
import { APP_VERSION_LABEL } from "@/config/version";
import LogoutButton from "@/components/auth/LogoutButton";
import BranchSwitcher from "./BranchSwitcher";

// Top bar. The menu button is only visible on small screens.
export default function Topbar({ onMenuClick, deploymentMode, user }) {
  return (
    <div className="topbar">
      <button type="button" className="menu-button" onClick={onMenuClick} aria-label="Open menu">
        Menu
      </button>
      <div className="topbar-spacer" />
      {user.clinicName ? <span className="topbar-chip">{user.clinicName}</span> : null}
      <BranchSwitcher branches={user.branches} currentBranchId={user.currentBranchId} />
      <span className="topbar-chip">{deploymentMode === "local" ? "Local install" : "Cloud"}</span>
      <span className="topbar-chip">{APP_VERSION_LABEL}</span>
      <Link href="/dashboard/account" className="topbar-user" title="My account">
        <strong>{user.name}</strong>
        <small>{user.roleLabel}</small>
      </Link>
      <LogoutButton />
    </div>
  );
}
