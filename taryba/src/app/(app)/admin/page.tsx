import type { Metadata } from "next";
import { Activity, CalendarDays, Percent, UserCheck, UserPlus, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { committeeMap, getCommittees, profileNames } from "@/lib/data";
import { attendanceSummary, resolvePeriod, totalsOf } from "@/lib/stats";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { BarList } from "@/components/charts/bar-list";
import { EventItem } from "@/components/meetings/event-item";
import { ActivityList } from "@/components/admin/activity-list";

export const metadata: Metadata = { title: "Administravimas" };

export default async function AdminOverviewPage() {
  const supabase = await createClient();
  const [committees, list, period] = await Promise.all([committeeMap(), getCommittees(), resolvePeriod({})]);
  const [{ data: overview }, { data: upcoming }, { data: logs }, summary] = await Promise.all([
    supabase.rpc("member_overview"),
    supabase.from("events").select("*").gte("ends_at", new Date().toISOString()).order("starts_at").limit(5),
    supabase.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(8),
    attendanceSummary({ fromUtc: period.fromUtc, toUtc: period.toUtc }),
  ]);
  const rows = overview ?? [];
  const sum = (f: (r: (typeof rows)[number]) => boolean) => rows.filter(f).reduce((s, r) => s + r.members, 0);
  const active = sum((r) => r.status === "active");
  const pending = sum((r) => r.status === "pending");
  const inactive = sum((r) => r.status === "inactive");
  const total = active + inactive;
  const totals = totalsOf(summary);
  const names = await profileNames((logs ?? []).map((l) => l.actor_id));

  const distribution = [
    ...list.map((c) => ({ key: c.id, label: c.name, value: sum((r) => r.status === "active" && r.committee_id === c.id), color: c.color })),
    { key: "none", label: "Be komiteto", value: sum((r) => r.status === "active" && r.committee_id === null), color: "var(--subtle)" },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Iš viso narių" value={total} hint={`Neaktyvių ${inactive}`} icon={Users} href="/admin/members" />
        <StatCard label="Aktyvūs nariai" value={active} icon={UserCheck} tone="success" href="/admin/members?status=active" />
        <StatCard label="Laukia patvirtinimo" value={pending} icon={UserPlus} tone={pending ? "warning" : "neutral"} href="/admin/pending" />
        <StatCard label="Artėjantys susirinkimai" value={upcoming?.length ?? 0} hint="Artimiausi 5" icon={CalendarDays} href="/admin/meetings" />
        <StatCard
          label="Bendras lankomumas"
          value={totals.rate === null ? "—" : `${totals.rate}%`}
          hint={`Tikslas ${period.goal}% · nuo mokslo metų pradžios`}
          icon={Percent}
          tone={totals.rate === null ? "neutral" : totals.rate >= period.goal ? "success" : "warning"}
          href="/admin/statistics"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader title="Narių pasiskirstymas pagal komitetus" description="Aktyvūs nariai" />
          <CardBody>
            <BarList items={distribution} ariaLabel="Aktyvių narių skaičius pagal komitetus" />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Lankomumas pagal komitetus" description="Nuo mokslo metų pradžios" />
          <CardBody>
            <BarList
              items={list.map((c) => {
                const t = totalsOf(summary.filter((s) => s.committee_id === c.id));
                return { key: c.id, label: c.name, value: t.rate, color: c.color, suffix: "%", hint: `${c.name}: ${t.rate ?? "—"}%` };
              })}
              max={100}
              goal={period.goal}
              ariaLabel="Lankomumas pagal komitetus"
            />
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader title="Artėjantys susirinkimai" action={<ButtonLink href="/meetings" variant="ghost" size="sm">Kalendorius</ButtonLink>} />
          {upcoming?.length ? (
            <ul className="divide-y divide-border">{upcoming.map((e) => <EventItem key={e.id} event={e} committees={committees} />)}</ul>
          ) : (
            <EmptyState icon={CalendarDays} title="Artėjančių susirinkimų nėra" className="py-8" />
          )}
        </Card>
        <Card>
          <CardHeader title="Naujausi veiksmai" icon={<Activity className="size-4" aria-hidden />} action={<ButtonLink href="/admin/activity" variant="ghost" size="sm">Visa istorija</ButtonLink>} />
          {logs?.length ? <ActivityList logs={logs} names={names} /> : <EmptyState icon={Activity} title="Veiksmų dar nėra" className="py-8" />}
        </Card>
      </div>
    </div>
  );
}
