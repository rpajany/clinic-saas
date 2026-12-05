"use client"; // error boundaries must be client components

// Shown when something unexpected breaks while a page is loading.
export default function GlobalError({ reset }) {
  return (
    <main className="home">
      <div className="home-inner">
        <h1>Something went wrong</h1>
        <p className="home-lead">The page could not be loaded. Try again, and contact support if it keeps happening.</p>
        <button type="button" className="btn btn-primary" onClick={() => reset()}>Try again</button>
      </div>
    </main>
  );
}
