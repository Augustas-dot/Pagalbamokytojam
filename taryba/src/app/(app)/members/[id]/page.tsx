import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarCheck2, Mail, Settings2 } from "lucide-react";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { committeeMap } from "@/lib/data";
import { attendanceSummary, resolvePeriod, totalsOf } from "@/lib/stats";
import { attendanceRecords } from "@/lib/attendance-records";
import { ROLE_LABEL, STATUS_LABEL, can, isAdmin, isLeader } from "@/lib/roles";
import { formatDate, fullName } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Badge, CommitteeBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { AttendanceBar } from "@/components/charts/attendance-bar";
import { HistoryTable } from "@/components/attendance/history-table";

export const metadata: Metadata = { title: "Narys" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function MemberPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const profile = await requirePermission(can.viewMembers);
  const supabase = await createClient();
  const { data: m } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
  if (!m) notFound();

  const committees = await committeeMap();
  const c = m.committee_id ? committees.get(m.committee_id) : undefined;
  // Lankomumą mato vadovybė ir to paties komiteto koordinatorius (taip pat užtikrina RLS)
  const statsAllowed = isLeader(profile) || (m.committee_id !== null && m.committee_id === profile.committee_id) || m.id === profile.id;
  const period = await resolvePeriod({});
  const [summary, history] = statsAllowed
    ? await Promise.all([
        attendanceSummary({ fromUtc: period.fromUtc, toUtc: period.toUtc, profile: m.id }),
        attendanceRecords({ fromUtc: period.fromUtc, toUtc: period.toUtc, profile: m.id, limitEvents: 200 }),
      ])
    : [[], []];
  const totals = totalsOf(summary);

  return (
    <>
      <PageHeader
        title={fullName(m)}
        back={{ href: "/members", label: "Nariai" }}
        actions={
          isAdmin(profile) ? (
            <ButtonLink href={`/admin/members/${m.id}`} variant="secondary" size="sm">
              <Settings2 className="size-4" aria-hidden />
              Valdyti narį
            </ButtonLink>
          ) : null
        }
      />
      <div className="grid gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
        <Card className="self-start">
          <CardBody className="flex flex-col items-center p-6 text-center">
            <Avatar person={m} size="lg" />
            <p className="mt-3 text-lg font-semibold text-ink">{fullName(m)}</p>
            <p className="text-sm text-muted">{m.class_name ? `${m.class_name} klasė` : "Klasė nenurodyta"}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              <Badge tone="accent">{ROLE_LABEL[m.role]}</Badge>
              {c ? <CommitteeBadge name={c.name} color={c.color} /> : null}
              <Badge tone={m.status === "active" ? "success" : "neutral"}>{STATUS_LABEL[m.status]}</Badge>
            </div>
          </CardBody>
          <dl className="space-y-3 border-t border-border px-5 py-4 text-sm">
            <div className="flex items-center gap-2">
              <Mail className="size-4 text-muted" aria-hidden />
              <dt className="sr-only">El. paštas</dt>
              <dd>
                <a href={`mailto:${m.email}`} className="text-accent hover:underline">
                  {m.email}
                </a>
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Užsiregistravo</dt>
              <dd className="text-ink-2">{formatDate(m.created_at)}</dd>
            </div>
            {m.approved_at ? (
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Patvirtintas</dt>
                <dd className="text-ink-2">{formatDate(m.approved_at)}</dd>
              </div>
            ) : null}
          </dl>
        </Card>

        <div className="space-y-5">
          {statsAllowed ? (
            <>
              <Card>
                <CardHeader title="Lankomumas" description={`Nuo mokslo metų pradžios · dalyvavimas ${totals.rate === null ? "—" : `${totals.rate}%`} (tikslas ${period.goal}%)`} />
                <CardBody>
                  <AttendanceBar counts={totals} unmarked={totals.unmarked} />
                </CardBody>
              </Card>
              <Card>
                <CardHeader title="Istorija" action={<ButtonLink href={`/attendance?member=${m.id}`} variant="ghost" size="sm">Filtruoti</ButtonLink>} />
                {history.length ? <HistoryTable records={history} committees={committees} /> : <EmptyState icon={CalendarCheck2} title="Susirinkimų dar nebuvo" className="py-8" />}
              </Card>
            </>
          ) : (
            <Card>
              <EmptyState icon={CalendarCheck2} title="Lankomumo informacija neprieinama" description="Šio nario lankomumą mato tarybos vadovybė ir jo komiteto koordinatorius." />
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
