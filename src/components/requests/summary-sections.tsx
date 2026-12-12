import type { SummarySection } from "@/lib/requests/describe";
import { cn } from "@/lib/cn";

/** Užklausos parametrų suvestinė (naudojama peržiūroje ir užklausos puslapyje). */
export function SummarySections({ sections, className }: { sections: SummarySection[]; className?: string }) {
  if (!sections.length) return null;
  return (
    <div className={cn("space-y-5", className)}>
      {sections.map((s) => (
        <div key={s.title}>
          <h4 className="mb-2 text-xs font-semibold tracking-wide text-subtle uppercase">{s.title}</h4>
          <dl className="divide-y divide-border rounded-xl border border-border">
            {s.items.map((it) => (
              <div key={it.label} className="grid gap-1 px-4 py-3 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-4">
                <dt className="text-sm text-muted">{it.label}</dt>
                <dd className={cn("text-sm break-words whitespace-pre-line text-ink", it.emphasis && "font-medium")}>{it.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}
