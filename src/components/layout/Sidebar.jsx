"use client"; // needs the browser to know which page is open

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAVIGATION } from "@/config/navigation";

// Left-hand menu.
// - Items the user's role has no permission for are hidden.
// - Items not built yet are greyed out and show their version.
export default function Sidebar({ appName, open, onNavigate, permissions = [] }) {
  const pathname = usePathname();
  const items = NAVIGATION.filter((item) => !item.permission || permissions.includes(item.permission));

  return (
    <aside className={`sidebar ${open ? "sidebar-open" : ""}`} aria-label="Main menu">
      <Link href="/" className="brand" onClick={onNavigate}>
        <span className="brand-mark" aria-hidden="true">+</span>
        <span>{appName}</span>
      </Link>

      <nav>
        <ul className="nav-list">
          {items.map((item) => {
            // Dashboard matches exactly; other items also stay highlighted on their sub pages.
            const active = item.href === "/dashboard"
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <li key={item.href}>
                {item.available ? (
                  <Link
                    href={item.href}
                    className={`nav-item ${active ? "nav-item-active" : ""}`}
                    aria-current={active ? "page" : undefined}
                    onClick={onNavigate}
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span className="nav-item nav-item-disabled" aria-disabled="true">
                    {item.label}
                    <small>{item.version}</small>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
