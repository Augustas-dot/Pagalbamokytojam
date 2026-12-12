/** Įkėlimo būsena – rodoma, kol serveris ruošia puslapį. */
export function PageSkeleton() {
  return (
    <div role="status" aria-live="polite" className="animate-pulse">
      <span className="sr-only">Įkeliama…</span>
      <div className="mb-8 space-y-3">
        <div className="h-8 w-56 rounded-lg bg-surface-3" />
        <div className="h-4 w-80 max-w-full rounded bg-surface-3" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="h-28 rounded-2xl border border-border bg-surface" />
        ))}
      </div>
      <div className="mt-6 h-72 rounded-2xl border border-border bg-surface" />
    </div>
  );
}
