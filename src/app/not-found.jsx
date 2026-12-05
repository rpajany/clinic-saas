import Link from "next/link";

// Shown when a page does not exist.
export default function NotFound() {
  return (
    <main className="home">
      <div className="home-inner">
        <h1>Page not found</h1>
        <p className="home-lead">The page you opened does not exist or has moved.</p>
        <Link href="/dashboard" className="btn btn-primary">Go to dashboard</Link>
      </div>
    </main>
  );
}
