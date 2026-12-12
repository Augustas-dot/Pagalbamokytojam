import { ATTENDANCE_COLOR } from "@/lib/attendance-colors";
import { ATTENDANCE_LABEL } from "@/lib/roles";
import { cn } from "@/lib/cn";

type Counts = { present: number; late: number; excused: number; absent: number };
const KEYS = ["present", "late", "excused", "absent"] as const;

/**
 * Sudėtinė juosta: kaip pasiskirsto pažymėti lankomumo įrašai. Segmentus
 * skiria 2px tarpas, tapatybę nešioja legenda su skaičiais; užvedus pelę –
 * paaiškinimas.
 */
export function AttendanceBar({ counts, unmarked = 0, showLegend = true, className }: { counts: Counts; unmarked?: number; showLegend?: boolean; className?: string }) {
  const total = KEYS.reduce((s, k) => s + counts[k], 0) + unmarked;
  return (
    <div className={className}>
      <div className="flex h-2.5 w-full gap-[2px] overflow-hidden rounded-full bg-surface-3" role="img" aria-label={KEYS.map((k) => `${ATTENDANCE_LABEL[k]}: ${counts[k]}`).join(", ") + (unmarked ? `, nežymėta: ${unmarked}` : "")}>
        {total > 0
          ? KEYS.filter((k) => counts[k] > 0).map((k) => (
              <span key={k} className="group relative h-full first:rounded-l-full last:rounded-r-full" style={{ width: `${(counts[k] / total) * 100}%`, backgroundColor: ATTENDANCE_COLOR[k] }}>
                <Tip>{`${ATTENDANCE_LABEL[k]}: ${counts[k]} (${Math.round((counts[k] / total) * 100)}%)`}</Tip>
              </span>
            ))
          : null}
      </div>
      {showLegend ? (
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-muted">
          {KEYS.map((k) => (
            <li key={k} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm" style={{ backgroundColor: ATTENDANCE_COLOR[k] }} aria-hidden />
              {ATTENDANCE_LABEL[k]} <span className="font-medium text-ink tabular-nums">{counts[k]}</span>
            </li>
          ))}
          {unmarked > 0 ? (
            <li className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-surface-3 ring-1 ring-border-strong ring-inset" aria-hidden />
              Nežymėta <span className="font-medium text-ink tabular-nums">{unmarked}</span>
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}

/** Lengvas CSS paaiškinimas virš žymės (rodomas užvedus pelę ar fokusavus). */
export function Tip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      role="tooltip"
      className={cn(
        "pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 rounded-md bg-ink px-2 py-1 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100",
        className,
      )}
    >
      {children}
    </span>
  );
}
