"use client";

import { useState } from "react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

// Page frame used by every dashboard page: sidebar + top bar + content area.
// It is a client component only because it remembers if the mobile menu is open.
export default function DashboardShell({ appName, deploymentMode, user, permissions, children }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="shell">
      <Sidebar
        appName={appName}
        open={menuOpen}
        permissions={permissions}
        onNavigate={() => setMenuOpen(false)}
      />
      {menuOpen ? <div className="scrim" onClick={() => setMenuOpen(false)} /> : null}
      <div className="shell-main">
        <Topbar onMenuClick={() => setMenuOpen(true)} deploymentMode={deploymentMode} user={user} />
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
