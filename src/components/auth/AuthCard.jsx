import Link from "next/link";

// Centered card used by the sign in and register pages.
export default function AuthCard({ appName, title, subtitle, children, footer }) {
  return (
    <main className="auth-page">
      <div className="auth-card">
        <Link href="/" className="auth-brand">
          <span className="brand-mark" aria-hidden="true">+</span>
          <span>{appName}</span>
        </Link>
        <h1>{title}</h1>
        {subtitle ? <p className="muted">{subtitle}</p> : null}
        {children}
        {footer ? <p className="auth-footer muted">{footer}</p> : null}
      </div>
    </main>
  );
}
