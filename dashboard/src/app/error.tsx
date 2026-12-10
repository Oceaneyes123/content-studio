"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <section className="empty"><div><h1>Could not load this page</h1><p>Check that the database is available, then try again.</p></div>
    <button className="button" onClick={reset}>Try again</button>
  </section>;
}
