import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight, Flag, MapPin, PartyPopper } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { requireAdminPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { addDays, daysUntil, formatClock, formatMonth, formatDayMonth, formatMonthShort, formatPlainDateLong, todayInVilnius } from "@/lib/format";
import { CATEGORY_META } from "@/lib/requests/categories";
import type { RequestCategory, RequestStatus } from "@/lib/types";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Kalendorius" };

const WEEKDAYS = ["Pr", "An", "Tr", "Kt", "Pn", "Št", "Sk"];
const WEEKDAYS_LONG = ["Pirmadienis", "Antradienis", "Trečiadienis", "Ketvirtadienis", "Penktadienis", "Šeštadienis", "Sekmadienis"];

type Entry = {
  key: string;
  date: string;
  kind: "event" | "due";
  requestId: string;
  number: string;
  title: string;
  category: RequestCategory;
  status: RequestStatus;
  teacher: string;
  start: string | null;
  end: string | null;
  location: string | null;
};

/** Pirmadienis savaitės, kuriai priklauso data. */
function startOfWeek(date: string) {
  const dow = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7; // 0 = pirmadienis
  return addDays(date, -dow);
}

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ view?: string; date?: string }> }) {
  await requireAdminPage();
  const sp = await searchParams;
  const today = todayInVilnius();
  const view = sp.view === "week" ? "week" : "month";
  const anchor = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) && !Number.isNaN(Date.parse(sp.date)) ? sp.date : today;

  const [y, m] = anchor.split("-").map(Number);
  const monthStart = `${anchor.slice(0, 7)}-01`;
  const gridStart = view === "month" ? startOfWeek(monthStart) : startOfWeek(anchor);
  const gridDays = view === "month" ? 42 : 7;
  const gridEnd = addDays(gridStart, gridDays - 1);
  const upcomingEnd = addDays(today, 30);
  const rangeStart = gridStart < today ? gridStart : today;
  const rangeEnd = gridEnd > upcomingEnd ? gridEnd : upcomingEnd;

  const supabase = await createClient();
  const columns = "id, request_number, title, category, status, due_date, event_date, event_start_time, event_end_time, event_location, profiles!requests_user_id_fkey(full_name)";
  const [{ data: byDue }, { data: byEvent }] = await Promise.all([
    supabase.from("requests").select(columns).neq("status", "cancelled").gte("due_date", rangeStart).lte("due_date", rangeEnd),
    supabase.from("requests").select(columns).neq("status", "cancelled").gte("event_date", rangeStart).lte("event_date", rangeEnd),
  ]);

  const entries = new Map<string, Entry>();
  for (const r of [...(byDue ?? []), ...(byEvent ?? [])]) {
    const base = { requestId: r.id, number: r.request_number, title: r.title, category: r.category, status: r.status, teacher: r.profiles?.full_name ?? "—", start: null, end: null, location: null };
    if (r.event_date) {
      entries.set(`e-${r.id}`, { ...base, key: `e-${r.id}`, date: r.event_date, kind: "event", start: r.event_start_time, end: r.event_end_time, location: r.event_location });
    }
    if (r.due_date && r.due_date !== r.event_date) {
      entries.set(`d-${r.id}`, { ...base, key: `d-${r.id}`, date: r.due_date, kind: "due" });
    }
  }
  const sorted = [...entries.values()].sort((a, b) => a.date.localeCompare(b.date) || (a.start ?? "99").localeCompare(b.start ?? "99"));
  const byDate = new Map<string, Entry[]>();
  for (const e of sorted) byDate.set(e.date, [...(byDate.get(e.date) ?? []), e]);

  const upcoming = sorted.filter((e) => e.date >= today && e.date <= upcomingEnd && e.status !== "completed");
  const upcomingEvents = upcoming.filter((e) => e.kind === "event");

  const prev = view === "month" ? `${new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 10)}` : addDays(gridStart, -7);
  const next = view === "month" ? `${new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10)}` : addDays(gridStart, 7);
  const title = view === "month" ? formatMonth(y, m) : `${formatDayMonth(gridStart)} – ${formatDayMonth(gridEnd)}`;
  const href = (v: string, d: string) => `/admin/calendar?view=${v}&date=${d}`;

  const days = Array.from({ length: gridDays }, (_, i) => addDays(gridStart, i));

  return (
    <>
      <PageHeader title="Kalendorius" description="Renginiai ir užklausų terminai. Visos datos – Lietuvos laiku." />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link href={href(view, prev)} className="rounded-xl border border-border bg-surface p-2 shadow-xs hover:border-border-strong" aria-label={view === "month" ? "Ankstesnis mėnuo" : "Ankstesnė savaitė"}>
            <ChevronLeft className="size-5" aria-hidden />
          </Link>
          <Link href={href(view, next)} className="rounded-xl border border-border bg-surface p-2 shadow-xs hover:border-border-strong" aria-label={view === "month" ? "Kitas mėnuo" : "Kita savaitė"}>
            <ChevronRight className="size-5" aria-hidden />
          </Link>
          <h2 className="ml-1 font-display text-lg font-semibold tracking-[-0.01em]" aria-live="polite">
            {title}
          </h2>
          <Link href={href(view, today)} className="ml-2 rounded-lg px-2.5 py-1.5 text-sm font-medium text-accent hover:bg-accent-soft">
            Šiandien
          </Link>
        </div>
        <div className="inline-flex rounded-xl border border-border bg-surface p-1 shadow-xs" role="group" aria-label="Kalendoriaus vaizdas">
          {(["month", "week"] as const).map((v) => (
            <Link
              key={v}
              href={href(v, anchor)}
              aria-current={view === v ? "page" : undefined}
              className={cn("rounded-lg px-3 py-1.5 text-sm font-medium", view === v ? "bg-ink text-white" : "text-ink-2 hover:bg-surface-2")}
            >
              {v === "month" ? "Mėnuo" : "Savaitė"}
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          {view === "month" ? (
            <Card className="overflow-hidden">
              {/* Kompiuteris / planšetė: tinklelis */}
              <div className="hidden sm:block">
                <div className="grid grid-cols-7 border-b border-border bg-surface-2 text-center text-xs font-semibold text-muted" aria-hidden>
                  {WEEKDAYS.map((d) => (
                    <div key={d} className="py-2">
                      {d}
                    </div>
                  ))}
                </div>
                <ol className="grid grid-cols-7">
                  {days.map((d, i) => {
                    const inMonth = d.slice(0, 7) === anchor.slice(0, 7);
                    const items = byDate.get(d) ?? [];
                    return (
                      <li key={d} className={cn("min-h-28 border-border p-1.5", i % 7 !== 6 && "border-r", i < 35 && "border-b", !inMonth && "bg-surface-2/60")}>
                        <div className={cn("mb-1 flex size-7 items-center justify-center rounded-full text-xs font-semibold tabular-nums", d === today ? "bg-accent text-white" : inMonth ? "text-ink-2" : "text-subtle")}>
                          <span className="sr-only">{formatPlainDateLong(d)}</span>
                          <span aria-hidden>{Number(d.slice(8))}</span>
                        </div>
                        <ul className="space-y-1">
                          {items.slice(0, 3).map((e) => (
                            <li key={e.key}>
                              <EntryChip entry={e} />
                            </li>
                          ))}
                          {items.length > 3 ? (
                            <li>
                              <Link href={href("week", d)} className="block px-1 text-[0.7rem] font-medium text-muted hover:text-accent">
                                +{items.length - 3} daugiau
                              </Link>
                            </li>
                          ) : null}
                        </ul>
                      </li>
                    );
                  })}
                </ol>
              </div>
              {/* Telefonas: dienų sąrašas */}
              <div className="sm:hidden">
                <DayList days={days.filter((d) => d.slice(0, 7) === anchor.slice(0, 7))} byDate={byDate} today={today} onlyWithEntries />
              </div>
            </Card>
          ) : (
            <Card className="overflow-hidden">
              <DayList days={days} byDate={byDate} today={today} />
            </Card>
          )}
          <p className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-violet" aria-hidden /> Renginys
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-accent" aria-hidden /> Užklausos terminas
            </span>
          </p>
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader title="Artimiausi renginiai" description="Per 30 dienų" icon={<PartyPopper className="size-5" />} />
            <CardBody className="pt-2">
              {upcomingEvents.length === 0 ? (
                <p className="text-sm text-muted">Artimiausiu metu renginių nėra.</p>
              ) : (
                <ul className="space-y-3">
                  {upcomingEvents.slice(0, 8).map((e) => (
                    <UpcomingItem key={e.key} entry={e} today={today} />
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Artėjantys terminai" description="Per 30 dienų" icon={<Flag className="size-5" />} />
            <CardBody className="pt-2">
              {upcoming.filter((e) => e.kind === "due").length === 0 ? (
                <p className="text-sm text-muted">Artėjančių terminų nėra.</p>
              ) : (
                <ul className="space-y-3">
                  {upcoming
                    .filter((e) => e.kind === "due")
                    .slice(0, 8)
                    .map((e) => (
                      <UpcomingItem key={e.key} entry={e} today={today} />
                    ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </aside>
      </div>
    </>
  );
}

function EntryChip({ entry }: { entry: Entry }) {
  const done = entry.status === "completed";
  return (
    <Link
      href={`/admin/requests/${entry.requestId}`}
      title={`${entry.number} · ${entry.title} · ${entry.teacher}`}
      className={cn(
        "block truncate rounded-md px-1.5 py-0.5 text-[0.7rem] leading-tight font-medium",
        entry.kind === "event" ? "bg-violet-soft text-violet" : "bg-accent-soft text-accent",
        done && "line-through opacity-60",
      )}
    >
      {entry.kind === "event" && entry.start ? `${formatClock(entry.start)} ` : ""}
      {entry.title}
    </Link>
  );
}

function DayList({ days, byDate, today, onlyWithEntries }: { days: string[]; byDate: Map<string, Entry[]>; today: string; onlyWithEntries?: boolean }) {
  const shown = onlyWithEntries ? days.filter((d) => byDate.has(d)) : days;
  if (shown.length === 0) return <EmptyState icon={<CalendarDays />} title="Šį mėnesį įrašų nėra" />;
  return (
    <ol className="divide-y divide-border">
      {shown.map((d) => {
        const items = byDate.get(d) ?? [];
        const dow = (new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7;
        return (
          <li key={d} className={cn("flex gap-4 px-4 py-3.5 sm:px-5", d === today && "bg-accent-soft/40")}>
            <div className="w-14 shrink-0 text-center">
              <div className="text-xs font-medium text-muted">{WEEKDAYS[dow]}</div>
              <div className={cn("mx-auto mt-0.5 flex size-9 items-center justify-center rounded-full font-display text-base font-bold tabular-nums", d === today ? "bg-accent text-white" : "text-ink")}>
                {Number(d.slice(8))}
              </div>
              <span className="sr-only">
                {WEEKDAYS_LONG[dow]}, {formatPlainDateLong(d)}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              {items.length === 0 ? (
                <p className="pt-2 text-sm text-subtle">Įrašų nėra</p>
              ) : (
                <ul className="space-y-2">
                  {items.map((e) => (
                    <li key={e.key}>
                      <Link href={`/admin/requests/${e.requestId}`} className="block rounded-xl border border-border px-3 py-2.5 transition-colors hover:border-border-strong hover:bg-surface-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={e.kind === "event" ? "violet" : "accent"} size="sm">
                            {e.kind === "event" ? "Renginys" : "Terminas"}
                          </Badge>
                          {e.kind === "event" && e.start ? (
                            <span className="text-xs font-semibold text-ink-2 tabular-nums">
                              {formatClock(e.start)}
                              {e.end ? `–${formatClock(e.end)}` : ""}
                            </span>
                          ) : null}
                          <StatusBadge status={e.status} audience="admin" size="sm" />
                        </div>
                        <p className={cn("mt-1 truncate font-semibold text-ink", e.status === "completed" && "line-through opacity-60")}>{e.title}</p>
                        <p className="truncate text-xs text-muted">
                          {e.number} · {CATEGORY_META[e.category].short} · {e.teacher}
                          {e.location ? ` · ${e.location}` : ""}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function UpcomingItem({ entry, today }: { entry: Entry; today: string }) {
  const d = daysUntil(entry.date, today);
  return (
    <li>
      <Link href={`/admin/requests/${entry.requestId}`} className="group flex gap-3">
        <div className={cn("flex w-12 shrink-0 flex-col items-center rounded-xl py-1.5", entry.kind === "event" ? "bg-violet-soft text-violet" : "bg-accent-soft text-accent")}>
          <span className="text-[0.65rem] font-semibold uppercase">{formatMonthShort(entry.date)}</span>
          <span className="font-display text-lg leading-none font-bold tabular-nums">{Number(entry.date.slice(8))}</span>
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink group-hover:text-accent">{entry.title}</p>
          <p className="truncate text-xs text-muted">
            {d === 0 ? "Šiandien" : d === 1 ? "Rytoj" : `Po ${d} d.`}
            {entry.start ? ` · ${formatClock(entry.start)}` : ""} · {entry.teacher}
          </p>
          {entry.location ? (
            <p className="flex items-center gap-1 truncate text-xs text-subtle">
              <MapPin className="size-3" aria-hidden />
              {entry.location}
            </p>
          ) : null}
        </div>
      </Link>
    </li>
  );
}
