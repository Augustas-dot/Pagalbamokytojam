import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, List, Plus } from "lucide-react";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { committeeMap, getCommittees } from "@/lib/data";
import { eventCounts } from "@/lib/stats";
import { can } from "@/lib/roles";
import { currentMonth, formatMonth, formatTime, isValidMonth, monthBounds, shiftMonth, toDateInput, todayVilnius } from "@/lib/format";
import { withParams } from "@/lib/url";
import { cn } from "@/lib/cn";
import type { AttendanceStatus, EventRow } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { ButtonLink, buttonClass } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Segmented } from "@/components/ui/segmented";
import { EventItem } from "@/components/meetings/event-item";
import { StatusChip } from "@/components/attendance/status-chip";

export const metadata: Metadata = { title: "Susirinkimai" };

const PAGE_SIZE = 20;
const WEEKDAYS = ["Pr", "An", "Tr", "Kt", "Pn", "Št", "Sk"];

type SP = { view?: string; month?: string; scope?: string; committee?: string; page?: string; deleted?: string };

export default async function MeetingsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const profile = await requireMember();
  const supabase = await createClient();
  const [committees, committeeList] = await Promise.all([committeeMap(), getCommittees()]);

  const view = sp.view === "list" ? "list" : "month";
  const scope = sp.scope === "past" ? "past" : "upcoming";
  const month = isValidMonth(sp.month) ? sp.month : currentMonth();
  const committeeFilter = sp.committee === "council" ? "council" : sp.committee && committees.has(Number(sp.committee)) ? sp.committee : undefined;
  const page = Math.max(1, Math.min(500, Number(sp.page) || 1));
  const current = { view: view === "list" ? "list" : undefined, month: view === "month" && sp.month ? month : undefined, scope: view === "list" && scope === "past" ? "past" : undefined, committee: committeeFilter };

  let query = supabase.from("events").select("*", { count: "exact" });
  if (committeeFilter === "council") query = query.is("committee_id", null);
  else if (committeeFilter) query = query.eq("committee_id", Number(committeeFilter));

  const now = new Date().toISOString();
  let events: EventRow[] = [];
  let total = 0;
  if (view === "month") {
    const { from, to } = monthBounds(month);
    const { data } = await query.gte("starts_at", from.toISOString()).lt("starts_at", to.toISOString()).order("starts_at").limit(300);
    events = data ?? [];
  } else {
    const q = scope === "upcoming" ? query.gte("ends_at", now).order("starts_at") : query.lt("ends_at", now).order("starts_at", { ascending: false });
    const { data, count } = await q.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
    events = data ?? [];
    total = count ?? 0;
  }

  // Praėjusių susirinkimų lankomumo informacija
  const past = events.filter((e) => e.track_attendance && e.starts_at <= now);
  const markable = past.filter((e) => can.markAttendance(profile, e.committee_id));
  const [counts, mine] = await Promise.all([
    eventCounts(markable.map((e) => e.id)),
    past.length
      ? supabase.from("attendance").select("event_id, status").eq("profile_id", profile.id).in("event_id", past.map((e) => e.id))
      : Promise.resolve({ data: [] as { event_id: string; status: AttendanceStatus }[] }),
  ]);
  const myStatus = new Map((mine.data ?? []).map((r) => [r.event_id, r.status]));

  function extra(e: EventRow) {
    if (!e.track_attendance || e.starts_at > now) return null;
    const c = counts.get(e.id);
    if (c) {
      const done = c.expected > 0 && c.marked >= c.expected;
      return <Badge tone={done ? "success" : "warning"}>{done ? "Lankomumas pažymėtas" : `Pažymėta ${c.marked}/${c.expected}`}</Badge>;
    }
    const s = myStatus.get(e.id);
    return s ? <StatusChip status={s} /> : null;
  }

  const filterItems = [
    { value: undefined, label: "Visi" },
    { value: "council", label: "Visa taryba" },
    ...committeeList.map((c) => ({ value: String(c.id), label: c.name })),
  ];

  return (
    <>
      <PageHeader
        title="Susirinkimai"
        description="Tarybos ir komitetų susirinkimai, veiklos ir renginiai."
        actions={
          can.createEvents(profile) ? (
            <ButtonLink href={view === "month" ? `/meetings/new?date=${month === currentMonth() ? todayVilnius() : `${month}-01`}` : "/meetings/new"}>
              <Plus className="size-4" aria-hidden />
              Naujas susirinkimas
            </ButtonLink>
          ) : null
        }
      />
      {sp.deleted ? <Alert tone="success" className="mb-4">Susirinkimas ištrintas.</Alert> : null}

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Segmented
          label="Rodinys"
          items={[
            { href: withParams("/meetings", current, { view: undefined, scope: undefined, page: undefined }), label: <><CalendarDays className="size-4" aria-hidden />Kalendorius</>, active: view === "month" },
            { href: withParams("/meetings", current, { view: "list", month: undefined, page: undefined }), label: <><List className="size-4" aria-hidden />Sąrašas</>, active: view === "list" },
          ]}
        />
        <nav aria-label="Auditorija" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 lg:pb-0">
          {filterItems.map((f) => (
            <Link
              key={f.label}
              href={withParams("/meetings", current, { committee: f.value, page: undefined })}
              aria-current={committeeFilter === f.value ? "page" : undefined}
              className={cn(
                "inline-flex h-8 shrink-0 items-center rounded-full border px-3 text-[13px] font-medium transition-colors",
                committeeFilter === f.value ? "border-ink bg-ink text-white" : "border-border bg-surface text-ink-2 hover:border-border-strong",
              )}
            >
              {f.label}
            </Link>
          ))}
        </nav>
      </div>

      {view === "month" ? (
        <MonthView month={month} events={events} current={current} canCreate={can.createEvents(profile)} committees={committees} extra={extra} />
      ) : (
        <Card>
          <CardHeader
            title={scope === "upcoming" ? "Artėjantys susirinkimai" : "Praėję susirinkimai"}
            description={`Iš viso: ${total}`}
            action={
              <Segmented
                label="Laikotarpis"
                items={[
                  { href: withParams("/meetings", current, { scope: undefined, page: undefined }), label: "Artėjantys", active: scope === "upcoming" },
                  { href: withParams("/meetings", current, { scope: "past", page: undefined }), label: "Praėję", active: scope === "past" },
                ]}
              />
            }
            className="flex-col sm:flex-row sm:items-center"
          />
          {events.length ? (
            <ul className="divide-y divide-border">
              {events.map((e) => (
                <EventItem key={e.id} event={e} committees={committees} extra={extra(e)} />
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={CalendarDays}
              title={scope === "upcoming" ? "Artėjančių susirinkimų nėra" : "Praėjusių susirinkimų nėra"}
              description={can.createEvents(profile) && scope === "upcoming" ? "Sukurkite pirmąjį susirinkimą." : undefined}
              action={can.createEvents(profile) && scope === "upcoming" ? <ButtonLink href="/meetings/new" variant="secondary"><CalendarPlus className="size-4" aria-hidden />Naujas susirinkimas</ButtonLink> : undefined}
            />
          )}
          {total > PAGE_SIZE ? (
            <div className="flex items-center justify-between border-t border-border px-5 py-3 text-sm text-muted">
              <span>
                Puslapis {page} iš {Math.ceil(total / PAGE_SIZE)}
              </span>
              <div className="flex gap-2">
                {page > 1 ? <ButtonLink size="sm" variant="secondary" href={withParams("/meetings", current, { page: page > 2 ? String(page - 1) : undefined })}>Ankstesnis</ButtonLink> : null}
                {page * PAGE_SIZE < total ? <ButtonLink size="sm" variant="secondary" href={withParams("/meetings", current, { page: String(page + 1) })}>Kitas</ButtonLink> : null}
              </div>
            </div>
          ) : null}
        </Card>
      )}
    </>
  );
}

function MonthView({
  month,
  events,
  current,
  canCreate,
  committees,
  extra,
}: {
  month: string;
  events: EventRow[];
  current: Record<string, string | undefined>;
  canCreate: boolean;
  committees: Awaited<ReturnType<typeof committeeMap>>;
  extra: (e: EventRow) => React.ReactNode;
}) {
  const [y, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7; // pirmadienis – pirma diena
  const cells = Math.ceil((lead + daysInMonth) / 7) * 7;
  const today = todayVilnius();
  const byDay = new Map<string, EventRow[]>();
  for (const e of events) {
    const d = toDateInput(e.starts_at);
    byDay.set(d, [...(byDay.get(d) ?? []), e]);
  }
  const color = (e: EventRow) => (e.committee_id ? (committees.get(e.committee_id)?.color ?? "var(--muted)") : "var(--ink)");

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden">
        <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          <h2 className="text-base font-semibold text-ink">{formatMonth(first)}</h2>
          <div className="flex items-center gap-1">
            <Link href={withParams("/meetings", current, { month: shiftMonth(month, -1) })} className={buttonClass("ghost", "sm", "px-2")} aria-label="Ankstesnis mėnuo">
              <ChevronLeft className="size-4" aria-hidden />
            </Link>
            <Link href={withParams("/meetings", current, { month: undefined })} className={buttonClass("secondary", "sm")}>
              Šiandien
            </Link>
            <Link href={withParams("/meetings", current, { month: shiftMonth(month, 1) })} className={buttonClass("ghost", "sm", "px-2")} aria-label="Kitas mėnuo">
              <ChevronRight className="size-4" aria-hidden />
            </Link>
          </div>
        </header>
        <div className="grid grid-cols-7 border-b border-border bg-surface-2 text-center text-xs font-medium text-muted">
          {WEEKDAYS.map((d) => (
            <div key={d} className="py-2">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {Array.from({ length: cells }, (_, i) => {
            const day = i - lead + 1;
            const inMonth = day >= 1 && day <= daysInMonth;
            const date = inMonth ? `${month}-${String(day).padStart(2, "0")}` : null;
            const list = date ? (byDay.get(date) ?? []) : [];
            const isToday = date === today;
            return (
              <div key={i} className={cn("group relative min-h-16 border-b border-border p-1 sm:min-h-28 sm:p-1.5 [&:not(:nth-child(7n))]:border-r", !inMonth && "bg-surface-2/60")}>
                {date ? (
                  <>
                    <div className="flex items-center justify-between">
                      <span className={cn("grid size-6 place-items-center rounded-full text-xs tabular-nums", isToday ? "bg-accent font-semibold text-white" : "text-ink-2")}>{day}</span>
                      {canCreate && date >= today ? (
                        <Link href={`/meetings/new?date=${date}`} className="hidden size-6 place-items-center rounded-md text-muted opacity-0 transition-opacity group-hover:opacity-100 hover:bg-surface-3 hover:text-ink focus-visible:opacity-100 sm:grid" aria-label={`Naujas susirinkimas ${date}`}>
                          <Plus className="size-3.5" aria-hidden />
                        </Link>
                      ) : null}
                    </div>
                    {/* mobiliajame – taškai, didesniame ekrane – pavadinimai */}
                    <div className="mt-1 flex flex-wrap gap-1 sm:hidden">
                      {list.map((e) => (
                        <span key={e.id} className="size-1.5 rounded-full" style={{ backgroundColor: color(e) }} aria-hidden />
                      ))}
                    </div>
                    <ul className="mt-1 hidden space-y-1 sm:block">
                      {list.slice(0, 3).map((e) => (
                        <li key={e.id}>
                          <Link href={`/meetings/${e.id}`} className="flex items-center gap-1.5 truncate rounded-md bg-surface-3 px-1.5 py-1 text-[12px] text-ink-2 hover:bg-accent-soft hover:text-accent" title={e.title}>
                            <span className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: color(e) }} aria-hidden />
                            <span className="tabular-nums text-muted">{formatTime(e.starts_at)}</span>
                            <span className="truncate">{e.title}</span>
                          </Link>
                        </li>
                      ))}
                      {list.length > 3 ? <li className="px-1.5 text-[11px] text-muted">+{list.length - 3} daugiau</li> : null}
                    </ul>
                  </>
                ) : null}
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 px-4 py-3 text-xs text-muted sm:px-5">
          <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-ink" aria-hidden />Visa taryba</span>
          {[...committees.values()].map((c) => (
            <span key={c.id} className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ backgroundColor: c.color }} aria-hidden />{c.name}</span>
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader title={`${formatMonth(first)} – susirinkimai`} description={events.length ? `Iš viso: ${events.length}` : undefined} />
        {events.length ? (
          <ul className="divide-y divide-border">
            {events.map((e) => (
              <EventItem key={e.id} event={e} committees={committees} extra={extra(e)} />
            ))}
          </ul>
        ) : (
          <EmptyState icon={CalendarDays} title="Šį mėnesį susirinkimų nėra" />
        )}
      </Card>
    </div>
  );
}
