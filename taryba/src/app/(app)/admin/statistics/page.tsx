import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCommittees } from "@/lib/data";
import { attendanceMonthly, attendanceSummary, resolvePeriod, totalsOf } from "@/lib/stats";
import { EVENT_TYPE_LABEL, ROLE_LABEL, ROLE_ORDER } from "@/lib/roles";
import { formatDate } from "@/lib/format";
import type { EventType } from "@/lib/types";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { BarList } from "@/components/charts/bar-list";
import { ColumnChart } from "@/components/charts/column-chart";
import { AttendanceBar } from "@/components/charts/attendance-bar";
import { PeriodFilter } from "@/components/attendance/period-filter";
import { monthlyColumns } from "@/components/attendance/monthly-columns";

export const metadata: Metadata = { title: "Statistikos" };

export default async function StatisticsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const sp = await searchParams;
  const period = await resolvePeriod(sp);
  const supabase = await createClient();
  const committees = await getCommittees();
  const [summary, monthly, { data: people }, { data: events }] = await Promise.all([
    attendanceSummary({ fromUtc: period.fromUtc, toUtc: period.toUtc }),
    attendanceMonthly({ fromUtc: period.fromUtc, toUtc: period.toUtc }),
    supabase.from("profiles").select("role, committee_id, class_name").eq("status", "active"),
    supabase.from("events").select("event_type, committee_id").gte("starts_at", period.fromUtc).lt("starts_at", period.toUtc),
  ]);
  const totals = totalsOf(summary);
  const active = people ?? [];
  const ev = events ?? [];

  const ranked = summary.filter((s) => s.rate !== null).sort((a, b) => (a.rate ?? 0) - (b.rate ?? 0));
  const lowest = ranked.slice(0, 8);
  const classes = new Map<string, number>();
  for (const p of active) {
    const k = p.class_name || "Nenurodyta";
    classes.set(k, (classes.get(k) ?? 0) + 1);
  }

  return (
    <div className="space-y-5">
      <PeriodFilter action="/admin/statistics" from={period.from} to={period.to} resetHref="/admin/statistics" />
      <p className="text-sm text-muted">Laikotarpis: {formatDate(period.from)} – {formatDate(period.to)}</p>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Aktyvūs nariai" value={active.length} />
        <StatCard label="Susirinkimai ir veiklos" value={ev.length} hint={`Visai tarybai ${ev.filter((e) => e.committee_id === null).length}`} />
        <StatCard label="Bendras lankomumas" value={totals.rate === null ? "—" : `${totals.rate}%`} hint={`Tikslas ${period.goal}%`} tone={totals.rate === null ? "neutral" : totals.rate >= period.goal ? "success" : "warning"} />
        <StatCard label="Žemiau tikslo" value={ranked.filter((r) => (r.rate ?? 0) < period.goal).length} hint="Narių, kurių lankomumas mažesnis už tikslą" />
      </div>

      <Card>
        <CardHeader title="Lankomumas pagal mėnesius" description="Visa taryba" />
        <CardBody>
          <ColumnChart columns={monthlyColumns(period.from, period.to, monthly)} goal={period.goal} ariaLabel="Tarybos lankomumas pagal mėnesius" />
        </CardBody>
      </Card>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader title="Lankomumas pagal komitetus" />
          <CardBody className="space-y-6">
            <BarList
              items={committees.map((c) => {
                const t = totalsOf(summary.filter((s) => s.committee_id === c.id));
                return { key: c.id, label: c.name, value: t.rate, color: c.color, suffix: "%", hint: `${c.name}: ${t.rate ?? "—"}%` };
              })}
              max={100}
              goal={period.goal}
              ariaLabel="Lankomumas pagal komitetus"
            />
            <div className="border-t border-border pt-5">
              <h3 className="mb-3 text-sm font-semibold text-ink">Visų įrašų pasiskirstymas</h3>
              <AttendanceBar counts={totals} unmarked={totals.unmarked} />
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Žemiausias lankomumas" description="Nariai, kuriems gali prireikti dėmesio" />
          {lowest.length ? (
            <ul className="divide-y divide-border">
              {lowest.map((r) => (
                <li key={r.profile_id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                  <Link href={`/attendance?member=${r.profile_id}`} className="min-w-0 truncate font-medium text-ink hover:text-accent">
                    {r.first_name} {r.last_name} <span className="font-normal text-muted">{r.class_name}</span>
                  </Link>
                  <span className={`font-semibold tabular-nums ${(r.rate ?? 0) >= period.goal ? "text-success" : "text-danger"}`}>{r.rate}%</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-8 text-center text-sm text-muted">Duomenų dar nėra.</p>
          )}
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Card>
          <CardHeader title="Nariai pagal vaidmenis" />
          <CardBody>
            <BarList items={ROLE_ORDER.map((r) => ({ key: r, label: ROLE_LABEL[r], value: active.filter((p) => p.role === r).length }))} ariaLabel="Nariai pagal vaidmenis" />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Nariai pagal komitetus" />
          <CardBody>
            <BarList
              items={[
                ...committees.map((c) => ({ key: c.id, label: c.name, value: active.filter((p) => p.committee_id === c.id).length, color: c.color })),
                { key: "none", label: "Be komiteto", value: active.filter((p) => p.committee_id === null).length, color: "var(--subtle)" },
              ]}
              ariaLabel="Nariai pagal komitetus"
            />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Susirinkimai pagal tipą" />
          <CardBody>
            <BarList items={(Object.keys(EVENT_TYPE_LABEL) as EventType[]).map((t) => ({ key: t, label: EVENT_TYPE_LABEL[t], value: ev.filter((e) => e.event_type === t).length }))} ariaLabel="Susirinkimai pagal tipą" />
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="Nariai pagal klases" />
        <CardBody>
          <BarList
            items={[...classes.entries()].sort((a, b) => a[0].localeCompare(b[0], "lt", { numeric: true })).map(([k, v]) => ({ key: k, label: k, value: v }))}
            ariaLabel="Nariai pagal klases"
          />
        </CardBody>
      </Card>
    </div>
  );
}
