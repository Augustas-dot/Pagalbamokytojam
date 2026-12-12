"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, MessageSquare, RotateCcw, Save, Search } from "lucide-react";
import type { AttendanceStatus } from "@/lib/types";
import { ATTENDANCE_LABEL } from "@/lib/roles";
import { saveAttendance } from "@/server/attendance";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { STATUS_STYLE } from "./status-chip";
import { cn } from "@/lib/cn";

export type MarkerRow = {
  id: string;
  first_name: string;
  last_name: string;
  class_name: string;
  committee: { name: string; color: string } | null;
  status: AttendanceStatus;
  note: string;
  markedBy: string | null;
  markedAt: string | null;
};

const OPTIONS: AttendanceStatus[] = ["present", "late", "excused", "absent", "unmarked"];

const ACTIVE: Record<AttendanceStatus, string> = {
  present: "bg-success text-white border-success",
  late: "bg-warning text-white border-warning",
  excused: "bg-info text-white border-info",
  absent: "bg-danger text-white border-danger",
  unmarked: "bg-ink-2 text-white border-ink-2",
};

const dtf = new Intl.DateTimeFormat("lt-LT", { timeZone: "Europe/Vilnius", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

/**
 * Lankomumo žymėjimas (tėvinis komponentas perduoda `key`, priklausantį nuo
 * išsaugotų duomenų, todėl po išsaugojimo būsena atsinaujina). Vienu paspaudimu keičiama būsena, galima pažymėti
 * visus dalyvavusiais, pridėti pastabą ir išsaugoti tik pakeistus įrašus.
 */
export function AttendanceMarker({ eventId, rows, disabledReason }: { eventId: string; rows: MarkerRow[]; disabledReason?: string }) {
  const router = useRouter();
  const initial = useMemo(() => new Map(rows.map((r) => [r.id, { status: r.status, note: r.note }])), [rows]);
  const [state, setState] = useState(initial);
  const [openNotes, setOpenNotes] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const changed = rows.filter((r) => {
    const a = state.get(r.id)!;
    const b = initial.get(r.id)!;
    return a.status !== b.status || a.note.trim() !== b.note;
  });
  const dirty = changed.length > 0;

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const counts = OPTIONS.reduce((acc, s) => ({ ...acc, [s]: 0 }), {} as Record<AttendanceStatus, number>);
  for (const v of state.values()) counts[v.status]++;

  const q = query.trim().toLocaleLowerCase("lt");
  const visible = q ? rows.filter((r) => `${r.first_name} ${r.last_name} ${r.class_name}`.toLocaleLowerCase("lt").includes(q)) : rows;
  const disabled = !!disabledReason || pending;

  function set(id: string, patch: Partial<{ status: AttendanceStatus; note: string }>) {
    setResult(null);
    setState((prev) => new Map(prev).set(id, { ...prev.get(id)!, ...patch }));
  }

  function markAll(status: AttendanceStatus) {
    setResult(null);
    setState((prev) => {
      const next = new Map(prev);
      for (const r of rows) next.set(r.id, { ...next.get(r.id)!, status });
      return next;
    });
  }

  function save() {
    const entries = changed.map((r) => ({ profile_id: r.id, status: state.get(r.id)!.status, note: state.get(r.id)!.note.trim() }));
    start(async () => {
      const res = await saveAttendance(eventId, entries);
      setResult({ ok: res.ok, text: res.ok ? (res.message ?? "Išsaugota.") : (res.error ?? "Nepavyko išsaugoti.") });
      if (res.ok) router.refresh();
    });
  }

  return (
    <div>
      <div className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ieškoti nario…"
            aria-label="Ieškoti nario"
            className="h-9 w-full rounded-lg border border-border-strong bg-surface pr-3 pl-9 text-sm outline-none focus:border-accent focus:ring-3 focus:ring-accent/15"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={() => markAll("present")} disabled={disabled}>
            <CheckCheck className="size-4" aria-hidden />
            Pažymėti visus dalyvavusiais
          </Button>
          {dirty ? (
            <Button type="button" variant="ghost" size="sm" onClick={() => { setState(initial); setResult(null); }} disabled={pending}>
              <RotateCcw className="size-4" aria-hidden />
              Atšaukti pakeitimus
            </Button>
          ) : null}
        </div>
      </div>

      <ul className="flex flex-wrap gap-x-4 gap-y-1 border-b border-border bg-surface-2 px-5 py-2.5 text-[13px] text-muted" aria-label="Suvestinė">
        {OPTIONS.map((s) => (
          <li key={s}>
            {ATTENDANCE_LABEL[s]}: <span className="font-semibold text-ink tabular-nums">{counts[s]}</span>
          </li>
        ))}
      </ul>

      <ul className="divide-y divide-border">
        {visible.map((r) => {
          const cur = state.get(r.id)!;
          const orig = initial.get(r.id)!;
          const rowDirty = cur.status !== orig.status || cur.note.trim() !== orig.note;
          const noteOpen = openNotes.has(r.id) || !!cur.note;
          return (
            <li key={r.id} className={cn("px-5 py-3 transition-colors", rowDirty && "bg-accent-soft/40")}>
              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar person={r} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">
                      {r.first_name} {r.last_name}
                      {r.class_name ? <span className="ml-1.5 font-normal text-muted">{r.class_name}</span> : null}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {r.committee ? (
                        <span className="inline-flex items-center gap-1">
                          <span className="size-1.5 rounded-full" style={{ backgroundColor: r.committee.color }} aria-hidden />
                          {r.committee.name}
                        </span>
                      ) : (
                        "Be komiteto"
                      )}
                      {r.markedAt ? <> · pažymėjo {r.markedBy ?? "—"}, {dtf.format(new Date(r.markedAt))}</> : null}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <div role="radiogroup" aria-label={`${r.first_name} ${r.last_name} lankomumas`} className="flex flex-wrap gap-1">
                    {OPTIONS.map((s) => {
                      const { Icon } = STATUS_STYLE[s];
                      const on = cur.status === s;
                      return (
                        <button
                          key={s}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          disabled={disabled}
                          onClick={() => set(r.id, { status: s })}
                          title={ATTENDANCE_LABEL[s]}
                          className={cn(
                            "inline-flex h-8 items-center gap-1 rounded-md border px-2 text-[12px] font-medium transition-colors disabled:opacity-60",
                            on ? ACTIVE[s] : "border-border bg-surface text-ink-2 hover:border-border-strong hover:bg-surface-2",
                          )}
                        >
                          <Icon className="size-3.5" aria-hidden />
                          <span className={cn(!on && "max-lg:sr-only")}>{ATTENDANCE_LABEL[s]}</span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenNotes((p) => new Set(p).add(r.id))}
                    className={cn("grid size-8 shrink-0 place-items-center rounded-md text-muted hover:bg-surface-3 hover:text-ink", noteOpen && "invisible")}
                    aria-label="Pridėti pastabą"
                    title="Pridėti pastabą"
                    disabled={disabled}
                  >
                    <MessageSquare className="size-4" aria-hidden />
                  </button>
                </div>
              </div>
              {noteOpen ? (
                <input
                  value={cur.note}
                  onChange={(e) => set(r.id, { note: e.target.value })}
                  maxLength={300}
                  disabled={disabled}
                  placeholder="Pastaba (pvz. pateisinimo priežastis)"
                  aria-label={`Pastaba: ${r.first_name} ${r.last_name}`}
                  className="mt-2 h-9 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm outline-none focus:border-accent focus:ring-3 focus:ring-accent/15 md:ml-10 md:w-[calc(100%-2.5rem)]"
                />
              ) : null}
            </li>
          );
        })}
        {visible.length === 0 ? <li className="px-5 py-8 text-center text-sm text-muted">Narių nerasta.</li> : null}
      </ul>

      <div className="sticky bottom-0 z-10 flex flex-col gap-3 rounded-b-xl border-t border-border bg-surface/95 px-5 py-3 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <p className={cn("text-sm", result ? (result.ok ? "text-success" : "text-danger") : "text-muted")} role="status" aria-live="polite">
          {result ? result.text : disabledReason ? disabledReason : dirty ? `Neišsaugotų pakeitimų: ${changed.length}` : "Visi pakeitimai išsaugoti."}
        </p>
        <Button type="button" onClick={save} disabled={!dirty || !!disabledReason} loading={pending}>
          {pending ? null : <Save className="size-4" aria-hidden />}
          Išsaugoti lankomumą
        </Button>
      </div>
    </div>
  );
}
