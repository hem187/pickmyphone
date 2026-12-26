/** Instant fallback shown while a route segment loads, so switching tabs never feels frozen. */
export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 sm:pt-14" aria-busy="true" aria-label="Loading page">
      <div className="h-10 w-56 animate-pulse rounded-2xl bg-card/80 sm:h-12" />
      <div className="mt-4 h-5 w-96 max-w-full animate-pulse rounded-xl bg-card/60" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-44 animate-pulse rounded-3xl border border-line bg-card/50" />
        ))}
      </div>
    </div>
  );
}
