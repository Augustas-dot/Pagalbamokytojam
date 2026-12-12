import Link from "next/link";
import { SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <main id="main" className="flex min-h-dvh items-center justify-center px-4">
      <div className="max-w-md text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-surface-3 text-muted">
          <SearchX className="size-7" aria-hidden />
        </span>
        <h1 className="mt-5 font-display text-2xl font-bold tracking-[-0.02em]">Puslapis nerastas</h1>
        <p className="mt-2 text-muted">Puslapis neegzistuoja arba neturite teisės jo matyti.</p>
        <Link href="/" className="mt-6 inline-flex h-11 items-center rounded-xl bg-ink px-5 text-sm font-semibold text-white hover:bg-ink/90">
          Grįžti į pradžią
        </Link>
      </div>
    </main>
  );
}
