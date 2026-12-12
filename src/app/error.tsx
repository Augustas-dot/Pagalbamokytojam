"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main id="main" className="flex min-h-[70dvh] items-center justify-center px-4">
      <div className="max-w-md text-center" role="alert">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-danger-soft text-danger">
          <AlertTriangle className="size-7" aria-hidden />
        </span>
        <h1 className="mt-5 font-display text-2xl font-bold tracking-[-0.02em]">Įvyko klaida</h1>
        <p className="mt-2 text-muted">Nepavyko įkelti puslapio. Pabandykite dar kartą – jei klaida kartojasi, praneškite administratoriui.</p>
        {error.digest ? <p className="mt-2 font-mono text-xs text-subtle">Klaidos kodas: {error.digest}</p> : null}
        <button type="button" onClick={reset} className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-5 text-sm font-semibold text-white hover:bg-ink/90">
          <RotateCcw className="size-4" aria-hidden />
          Bandyti dar kartą
        </button>
      </div>
    </main>
  );
}
