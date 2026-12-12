import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, Pencil, Sparkles, UserRound, Users } from "lucide-react";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { committeeMap, getCommittees } from "@/lib/data";
import { attendanceMonthly, attendanceSummary, resolvePeriod, totalsOf } from "@/lib/stats";
import { ROLE_LABEL, can, isAdmin } from "@/lib/roles";
import { fullName } from "@/lib/format";
import { cn } from "@/lib/cn";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { StatCard } from "@/components/ui/stat-card";
import { EventItem } from "@/components/meetings/event-item";
import { AttendanceBar } from "@/components/charts/attendance-bar";
import { ColumnChart } from "@/components/charts/column-chart";
import { monthlyColumns } from "@/components/attendance/monthly-columns";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = (await getCommittees()).find((x) => x.slug === slug);
  return { title: c ? c.name : "Komitetas" };
}

export default async function CommitteePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const profile = await requireMember();
  const committee = (await getCommittees()).find((c) => c.slug === slug);
  if (!committee) notFound();

  const supabase = await createClient();
  const committees = await committeeMap();
  const period = await resolvePeriod({});
  const now = new Date().toISOString();
  const statsAllowed = can.viewStats(profile) && (can.viewAllCommittees(profile) || profile.committee_id === committee.id);

  const [{ data: people }, { data: upcoming }, { data: recent }, { data: activities }, summary, monthly] = await Promise.all([
    supabase.from("profiles").select("id, first_name, last_name, class_name, role, email").eq("status", "active").eq("committee_id", committee.id).order("last_name").order("first_name"),
    supabase.from("events").select("*").eq("committee_id", committee.id).gte("ends_at", now).order("starts_at").limit(5),
    supabase.from("events").select("*").eq("committee_id", committee.id).lt("ends_at", now).neq("event_type", "activity").order("starts_at", { ascending: false }).limit(5),
    supabase.from("events").select("*").eq("committee_id", committee.id).eq("event_type", "activity").order("starts_at", { ascending: false }).limit(6),
    attendanceSummary({ fromUtc: period.fromUtc, toUtc: period.toUtc, committee: committee.id, profile: statsAllowed ? null : profile.id }),
    statsAllowed ? attendanceMonthly({ fromUtc: period.fromUtc, toUtc: period.toUtc, committee: committee.id }) : Promise.resolve([]),
  ]);
  const members = people ?? [];
  const coordinators = members.filter((p) => p.role === "committee_coordinator");
  const totals = totalsOf(summary);
  const rateById = new Map(summary.map((s) => [s.profile_id, s.rate]));

  return (
    <>
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            <span className="size-3.5 rounded-full" style={{ backgroundColor: committee.color }} aria-hidden />
            {committee.name}
          </span>
        }
        description="Komitetas"
        back={can.viewAllCommittees(profile) ? { href: "/committees", label: "Visi komitetai" } : undefined}
        actions={
          <>
            {isAdmin(profile) ? (
              <ButtonLink href="/admin/committees" variant="secondary" size="sm">
                <Pencil className="size-4" aria-hidden />
                Redaguoti
              </ButtonLink>
            ) : null}
            {can.manageEvent(profile, committee.id) ? (
              <ButtonLink href="/meetings/new" size="sm">
                <CalendarDays className="size-4" aria-hidden />
                Naujas susirinkimas
              </ButtonLink>
            ) : null}
          </>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          <Card>
            <CardHeader title="Apie komitetą" />
            <CardBody>
              <p className="text-[15px] leading-relaxed whitespace-pre-line text-ink-2">{committee.description || "Aprašymas dar nepateiktas."}</p>
            </CardBody>
          </Card>

          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Nariai" value={members.length} icon={Users} />
            <StatCard label={statsAllowed ? "Komiteto dalyvavimas" : "Mano dalyvavimas"} value={totals.rate === null ? "—" : `${totals.rate}%`} hint={`Tikslas ${period.goal}% · nuo mokslo metų pradžios`} tone={totals.rate === null ? "neutral" : totals.rate >= period.goal ? "success" : "warning"} />
            <StatCard label="Artėjantys susirinkimai" value={upcoming?.length ?? 0} icon={CalendarDays} />
          </div>

          <Card>
            <CardHeader title="Artėjantys susirinkimai" action={<ButtonLink href={`/meetings?view=list&committee=${committee.id}`} variant="ghost" size="sm">Visi</ButtonLink>} />
            {upcoming?.length ? (
              <ul className="divide-y divide-border">{upcoming.map((e) => <EventItem key={e.id} event={e} committees={committees} />)}</ul>
            ) : (
              <EmptyState icon={CalendarDays} title="Artėjančių susirinkimų nėra" className="py-8" />
            )}
          </Card>

          <Card>
            <CardHeader title="Veiklos ir renginiai" description="Komiteto organizuojamos veiklos" icon={<Sparkles className="size-4" aria-hidden />} />
            {activities?.length ? (
              <ul className="divide-y divide-border">{activities.map((e) => <EventItem key={e.id} event={e} committees={committees} />)}</ul>
            ) : (
              <EmptyState icon={Sparkles} title="Veiklų dar nėra" description="Veiklos – tai susirinkimai, kurių tipas „Veikla / renginys“." className="py-8" />
            )}
          </Card>

          <Card>
            <CardHeader title="Praėję susirinkimai" action={<ButtonLink href={`/meetings?view=list&scope=past&committee=${committee.id}`} variant="ghost" size="sm">Visi</ButtonLink>} />
            {recent?.length ? (
              <ul className="divide-y divide-border">{recent.map((e) => <EventItem key={e.id} event={e} committees={committees} />)}</ul>
            ) : (
              <EmptyState icon={CalendarDays} title="Praėjusių susirinkimų nėra" className="py-8" />
            )}
          </Card>

          {statsAllowed ? (
            <Card>
              <CardHeader
                title="Lankomumo statistika"
                description="Nuo mokslo metų pradžios"
                action={<ButtonLink href={`/attendance?committee=${committee.id}`} variant="ghost" size="sm">Išsamiau</ButtonLink>}
              />
              <CardBody className="space-y-6">
                <AttendanceBar counts={totals} unmarked={totals.unmarked} />
                {monthly.length ? <ColumnChart columns={monthlyColumns(period.from, period.to, monthly)} goal={period.goal} ariaLabel="Komiteto dalyvavimas pagal mėnesius" /> : null}
              </CardBody>
            </Card>
          ) : null}
        </div>

        <aside className="space-y-5">
          <Card>
            <CardHeader title="Koordinatorius" icon={<UserRound className="size-4" aria-hidden />} />
            <CardBody className="space-y-3">
              {coordinators.length ? (
                coordinators.map((p) => (
                  <div key={p.id} className="flex items-center gap-3">
                    <Avatar person={p} />
                    <div className="min-w-0">
                      <p className="font-medium text-ink">{fullName(p)}</p>
                      <p className="truncate text-xs text-muted">{p.email}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted">Koordinatorius dar nepaskirtas.</p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Nariai" description={`${members.length} aktyvūs nariai`} />
            {members.length ? (
              <ul className="divide-y divide-border">
                {members.map((p) => {
                  const rate = rateById.get(p.id);
                  const inner = (
                    <>
                      <Avatar person={p} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">{fullName(p)}</p>
                        <p className="text-xs text-muted">
                          {p.class_name || "—"}
                          {p.role !== "member" ? ` · ${ROLE_LABEL[p.role]}` : ""}
                        </p>
                      </div>
                      {statsAllowed && rate !== undefined ? (
                        <span className={cn("text-sm font-semibold tabular-nums", rate === null ? "text-muted" : rate >= period.goal ? "text-success" : "text-danger")}>{rate === null ? "—" : `${rate}%`}</span>
                      ) : p.id === profile.id ? (
                        <Badge tone="accent">Jūs</Badge>
                      ) : null}
                    </>
                  );
                  return (
                    <li key={p.id}>
                      {can.viewMembers(profile) ? (
                        <Link href={`/members/${p.id}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-surface-2">
                          {inner}
                        </Link>
                      ) : (
                        <div className="flex items-center gap-3 px-5 py-2.5">{inner}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState icon={Users} title="Narių dar nėra" className="py-8" />
            )}
          </Card>
        </aside>
      </div>
    </>
  );
}
