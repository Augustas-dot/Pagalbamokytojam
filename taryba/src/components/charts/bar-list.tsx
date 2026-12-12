import { Tip } from "./attendance-bar";

export type BarItem = { key: string | number; label: string; value: number | null; color?: string; hint?: string; suffix?: string };

/**
 * Horizontalios juostos (viena reikšmė kiekvienai kategorijai). Reikšmė –
 * juostos gale; kategorijos pavadinimas – eilutės etiketė; neaiškios
 * reikšmės (null) rodomos kaip „—“.
 */
export function BarList({ items, max, goal, ariaLabel }: { items: BarItem[]; max?: number; goal?: number; ariaLabel: string }) {
  const top = max ?? Math.max(1, ...items.map((i) => i.value ?? 0));
  return (
    <div role="list" aria-label={ariaLabel} className="space-y-3.5">
      {items.map((i) => {
        const pct = i.value === null ? 0 : Math.max(0, Math.min(100, (i.value / top) * 100));
        return (
          <div role="listitem" key={i.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5">
            <span className="truncate text-sm text-ink-2">{i.label}</span>
            <span className="text-sm font-semibold text-ink tabular-nums">{i.value === null ? "—" : `${i.value}${i.suffix ?? ""}`}</span>
            <div className="relative col-span-2 h-2 rounded-full bg-surface-3">
              <span
                className="group absolute inset-y-0 left-0 rounded-r-[4px] rounded-l-full transition-[width] duration-500"
                style={{ width: `${pct}%`, backgroundColor: i.color ?? "var(--accent)" }}
              >
                {i.hint ? <Tip>{i.hint}</Tip> : null}
              </span>
              {goal !== undefined ? (
                <span className="absolute -inset-y-1 w-0 border-l-[1.5px] border-dashed border-muted" style={{ left: `${(goal / top) * 100}%` }} aria-hidden />
              ) : null}
            </div>
          </div>
        );
      })}
      {goal !== undefined ? (
        <p className="flex items-center gap-2 pt-1 text-xs text-muted">
          <span className="h-3 w-0 border-l-[1.5px] border-dashed border-muted" aria-hidden />
          Tikslas {goal}%
        </p>
      ) : null}
    </div>
  );
}
