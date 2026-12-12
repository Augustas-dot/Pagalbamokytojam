import { HelpCircle } from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import { STATUS_META, STATUS_ORDER } from "@/lib/status";

/** Paaiškinimas mokytojui, ką reiškia kiekviena būsena. */
export function StatusLegend() {
  return (
    <details className="group rounded-2xl border border-border bg-surface shadow-xs">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
        <HelpCircle className="size-4 text-muted" aria-hidden />
        Ką reiškia užklausų būsenos?
        <span className="ml-auto text-xs font-medium text-muted group-open:hidden">Rodyti</span>
        <span className="ml-auto hidden text-xs font-medium text-muted group-open:inline">Slėpti</span>
      </summary>
      <dl className="grid gap-x-6 gap-y-4 border-t border-border px-5 py-5 sm:grid-cols-2">
        {STATUS_ORDER.map((s) => (
          <div key={s}>
            <dt>
              <StatusBadge status={s} size="sm" />
            </dt>
            <dd className="mt-1.5 text-sm text-muted">{STATUS_META[s].description}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
