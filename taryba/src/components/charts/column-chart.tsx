import { Tip } from "./attendance-bar";

export type Column = { key: string; label: string; value: number | null; hint: string };

/**
 * Stulpelinė diagrama (vienas rodiklis per laiką, 0–100 %). Tikslo linija –
 * brūkšninė su pavadinimu ir skaičiumi; reikšmė rašoma tik ant paskutinio
 * stulpelio, kitos – paaiškinime ir lentelėje.
 */
export function ColumnChart({ columns, goal, ariaLabel }: { columns: Column[]; goal?: number; ariaLabel: string }) {
  const last = [...columns].reverse().find((c) => c.value !== null);
  return (
    <figure aria-label={ariaLabel}>
      <div className="relative">
        {/* tinklelis */}
        <div className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between" aria-hidden>
          {[100, 75, 50, 25, 0].map((t) => (
            <div key={t} className="flex items-center gap-2">
              <span className="w-8 text-right text-[11px] text-subtle tabular-nums">{t}%</span>
              <span className="h-px flex-1 bg-border" />
            </div>
          ))}
        </div>
        <div className="relative ml-10 flex h-48 items-end gap-1 pb-6 sm:gap-2">
          {goal !== undefined ? (
            <div className="pointer-events-none absolute inset-x-0 z-[1] border-t-[1.5px] border-dashed border-muted" style={{ bottom: `calc(1.5rem + ${(goal / 100) * (192 - 24)}px)` }} aria-hidden>
              <span className="absolute -top-5 right-0 bg-surface px-1 text-[11px] font-medium text-muted">Tikslas {goal}%</span>
            </div>
          ) : null}
          {columns.map((c) => (
            <div key={c.key} className="group relative flex h-full flex-1 flex-col items-center justify-end" tabIndex={0} aria-label={c.hint}>
              {c.value !== null ? (
                <>
                  {c === last ? <span className="mb-1 text-xs font-semibold text-ink tabular-nums">{c.value}%</span> : null}
                  <span className="w-full max-w-6 rounded-t-[4px] bg-accent transition-[height] duration-500 group-hover:bg-accent-hover" style={{ height: `${Math.max(2, (c.value / 100) * (192 - 24 - (c === last ? 20 : 0)))}px` }} />
                </>
              ) : (
                <span className="mb-0.5 text-[11px] text-subtle">—</span>
              )}
              <Tip>{c.hint}</Tip>
              <span className="absolute -bottom-6 text-[11px] text-muted">{c.label}</span>
            </div>
          ))}
        </div>
      </div>
    </figure>
  );
}
