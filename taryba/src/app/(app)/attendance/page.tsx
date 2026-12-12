import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck2, Download, ListChecks, Percent, Users } from "lucide-react";
import { requireMember } from "@/lib/auth";
import { committeeMap, getCommittees } from "@/lib/data";
import { attendanceScope } from "@/lib/attendance-scope";
import { attendanceRecords } from "@/lib/attendance-records";
import { attendanceMonthly, attendanceSummary, totalsOf } from "@/lib/stats";
import { ROLE_LABEL, attendanceRate, isCoordinator, isLeader } from "@/lib/roles";
import { formatDate, fullName } from "@/lib/format";
import { withParams } from "@/lib/url";
import { cn } from "@/lib/cn";
import type { Role } from "@/lib/types";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { CommitteeBadge } from "@/components/ui/badge";
import { AttendanceBar } from "@/components/charts/attendance-bar";
import { ColumnChart } from "@/components/charts/column-chart";
import { BarList } from "@/components/charts/bar-list";
import { PeriodFilter } from "@/components/attendance/period-filter";
import { HistoryTable } from "@/components/attendance/history-table";
import { monthlyColumns } from "@/components/attendance/monthly-columns";

export const metadata: Metadata = { title: "Lankomumas" };

type SP = { from?: string; to?: string; committee?: string; member?: string };

export default async function AttendancePage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const profile = await requireMember();
  const scope = await attendanceScope(profile, sp);
  const { period } = scope;
  const [committees, committeeList] = await Promise.all([committeeMap(), getCommittees()]);
  const q = { fromUtc: period.fromUtc, toUtc: period.toUtc, committee: scope.committee, profile: scope.member };

  const [summary, monthly, history, allMembers] = await Promise.all([
    attendanceSummary(q),
    attendanceMonthly(q),
    scope.member ? attendanceRecords({ ...q, limitEvents: 300 }) : Promise.resolve([]),
    // narių sąrašas filtrui (be pasirinkto nario apribojimo)
    scope.personal ? Promise.resolve([]) : attendanceSummary({ ...q, profile: null }),
  ]);
  const totals = totalsOf(summary);
  const eventsHeld = new Set(history.map((r) => r.event.id)).size;
  const columns = monthlyColumns(period.from, period.to, monthly);

  const current = { from: sp.from, to: sp.to, committee: isLeader(profile) ? sp.committee : undefined, member: scope.personal ? undefined : (scope.member ?? undefined) };
  const exportHref = (kind: string) => withParams("/api/attendance/export", { from: period.from, to: period.to, committee: scope.committee ? String(scope.committee) : undefined, member: scope.personal ? undefined : (scope.member ?? undefined) }, { kind });
  const selected = scope.member ? summary.find((s) => s.profile_id === scope.member) : undefined;

  // Pasiskirstymas pagal komitetus (vadovybei, kai nepasirinktas komitetas)
  const byCommittee =
    isLeader(profile) && !scope.committee && !scope.member
      ? committeeList.map((c) => {
          const rows = summary.filter((r) => r.committee_id === c.id);
          const t = totalsOf(rows);
          return { key: c.id, label: c.name, value: t.rate, color: c.color, suffix: "%", hint: `${c.name}: ${t.rate ?? "—"}% · narių ${rows.length}` };
        })
      : [];

  const title = scope.personal ? "Mano lankomumas" : "Lankomumas";
  const description = scope.personal
    ? "Jūsų dalyvavimas tarybos ir komiteto susirinkimuose."
    : isCoordinator(profile)
      ? `Komiteto „${committees.get(profile.committee_id ?? -1)?.name ?? ""}“ lankomumo statistika.`
      : "Tarybos narių lankomumo statistika ir istorija.";

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        actions={
          <>
            {!scope.personal ? (
              <ButtonLink href={exportHref("summary")} variant="secondary" size="sm" prefetch={false}>
                <Download className="size-4" aria-hidden />
                Suvestinė CSV
              </ButtonLink>
            ) : null}
            <ButtonLink href={exportHref("records")} variant="secondary" size="sm" prefetch={false}>
              <Download className="size-4" aria-hidden />
              {scope.personal ? "Eksportuoti CSV" : "Įrašai CSV"}
            </ButtonLink>
          </>
        }
      />

      <PeriodFilter
        action="/attendance"
        from={period.from}
        to={period.to}
        committee={scope.committee ? String(scope.committee) : undefined}
        committees={isLeader(profile) ? committeeList : undefined}
        member={scope.member ?? undefined}
        members={scope.personal ? undefined : allMembers.map((m) => ({ id: m.profile_id, label: `${m.last_name} ${m.first_name}${m.class_name ? ` (${m.class_name})` : ""}` }))}
        resetHref="/attendance"
      />

      <p className="mb-4 text-sm text-muted">
        Laikotarpis: {formatDate(period.from)} – {formatDate(period.to)}
        {selected ? <> · narys <span className="font-medium text-ink">{fullName(selected)}</span></> : null}
        {scope.committee && !isCoordinator(profile) ? <> · komitetas <span className="font-medium text-ink">{committees.get(scope.committee)?.name}</span></> : null}
      </p>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Dalyvavimas" value={totals.rate === null ? "—" : `${totals.rate}%`} hint={`Tikslas ${period.goal}%`} icon={Percent} tone={totals.rate === null ? "neutral" : totals.rate >= period.goal ? "success" : "warning"} />
        <StatCard
          label={scope.member ? "Susirinkimai" : "Dalyvių vietos"}
          value={totals.meetings}
          hint={scope.member ? `Iš jų pažymėta ${totals.meetings - totals.unmarked}` : "Narių × susirinkimų, kuriuose jie turėjo dalyvauti"}
          icon={CalendarCheck2}
        />
        <StatCard label="Dalyvavo" value={totals.present + totals.late} hint={`Iš jų vėlavo ${totals.late}`} icon={ListChecks} tone="success" />
        <StatCard label="Nedalyvavo" value={totals.absent} hint={`Pateisinta ${totals.excused}`} icon={Users} tone={totals.absent ? "danger" : "neutral"} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card>
          <CardHeader title="Dalyvavimas pagal mėnesius" description="(dalyvavo + vėlavo) / (dalyvavo + vėlavo + nedalyvavo); pateisinti neįskaičiuojami" />
          <CardBody>
            {monthly.length ? <ColumnChart columns={columns} goal={period.goal} ariaLabel="Dalyvavimo procentas pagal mėnesius" /> : <EmptyState icon={CalendarCheck2} title="Pažymėto lankomumo dar nėra" className="py-8" />}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Pasiskirstymas" description="Visi įrašai per laikotarpį" />
          <CardBody>
            <AttendanceBar counts={totals} unmarked={totals.unmarked} />
            {byCommittee.length ? (
              <div className="mt-6 border-t border-border pt-5">
                <h3 className="mb-3 text-sm font-semibold text-ink">Pagal komitetus</h3>
                <BarList items={byCommittee} max={100} goal={period.goal} ariaLabel="Dalyvavimas pagal komitetus" />
              </div>
            ) : null}
          </CardBody>
        </Card>
      </div>

      {!scope.member ? (
        <Card className="mt-5">
          <CardHeader title="Nariai" description={`${summary.length} nariai · paspauskite vardą, kad pamatytumėte istoriją`} />
          {summary.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead>
                  <tr className="border-b border-border bg-surface-2 text-left text-xs text-muted">
                    <th className="px-5 py-2.5 font-medium">Narys</th>
                    <th className="px-3 py-2.5 font-medium">Komitetas</th>
                    <th className="px-3 py-2.5 text-right font-medium">Susirink.</th>
                    <th className="px-3 py-2.5 text-right font-medium">Dalyvavo</th>
                    <th className="px-3 py-2.5 text-right font-medium">Vėlavo</th>
                    <th className="px-3 py-2.5 text-right font-medium">Pateisinta</th>
                    <th className="px-3 py-2.5 text-right font-medium">Nedalyvavo</th>
                    <th className="px-3 py-2.5 text-right font-medium">Nežymėta</th>
                    <th className="px-5 py-2.5 text-right font-medium">%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {summary.map((r) => {
                    const c = r.committee_id ? committees.get(r.committee_id) : undefined;
                    return (
                      <tr key={r.profile_id} className="hover:bg-surface-2">
                        <td className="px-5 py-2.5">
                          <Link href={withParams("/attendance", current, { member: r.profile_id })} className="font-medium text-ink hover:text-accent">
                            {r.first_name} {r.last_name}
                          </Link>
                          <p className="text-xs text-muted">
                            {r.class_name || "—"} · {ROLE_LABEL[r.role as Role]}
                          </p>
                        </td>
                        <td className="px-3 py-2.5">{c ? <CommitteeBadge name={c.name} color={c.color} /> : <span className="text-muted">—</span>}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{r.meetings}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{r.present}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{r.late}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{r.excused}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{r.absent}</td>
                        <td className="px-3 py-2.5 text-right text-muted tabular-nums">{r.unmarked}</td>
                        <td className={cn("px-5 py-2.5 text-right font-semibold tabular-nums", r.rate === null ? "text-muted" : r.rate >= period.goal ? "text-success" : "text-danger")}>{r.rate === null ? "—" : `${r.rate}%`}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon={Users} title="Narių nerasta" />
          )}
        </Card>
      ) : (
        <Card className="mt-5">
          <CardHeader
            title={scope.personal ? "Mano istorija" : `${selected ? fullName(selected) : "Nario"} istorija`}
            description={`Susirinkimų: ${eventsHeld}${history.length && attendanceRate(totals) !== null ? ` · dalyvavimas ${attendanceRate(totals)}%` : ""}`}
            action={!scope.personal ? <ButtonLink href={withParams("/attendance", current, { member: undefined })} variant="ghost" size="sm">Visi nariai</ButtonLink> : undefined}
          />
          {history.length ? <HistoryTable records={history} committees={committees} /> : <EmptyState icon={CalendarCheck2} title="Šiuo laikotarpiu susirinkimų nebuvo" />}
        </Card>
      )}
    </>
  );
}
