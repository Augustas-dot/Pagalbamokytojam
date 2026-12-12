import type { Metadata } from "next";
import { KeyRound, ShieldCheck, UserRound } from "lucide-react";
import { requireMember } from "@/lib/auth";
import { committeeMap } from "@/lib/data";
import { attendanceSummary, resolvePeriod, totalsOf } from "@/lib/stats";
import { ROLE_DESCRIPTION, ROLE_LABEL, STATUS_LABEL } from "@/lib/roles";
import { formatDate, fullName } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Badge, CommitteeBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { AttendanceBar } from "@/components/charts/attendance-bar";
import { ProfileForm } from "./profile-form";
import { PasswordForm } from "./password-form";

export const metadata: Metadata = { title: "Mano profilis" };

export default async function ProfilePage() {
  const profile = await requireMember();
  const committees = await committeeMap();
  const c = profile.committee_id ? committees.get(profile.committee_id) : undefined;
  const period = await resolvePeriod({});
  const totals = totalsOf(await attendanceSummary({ fromUtc: period.fromUtc, toUtc: period.toUtc, profile: profile.id }));

  return (
    <>
      <PageHeader title="Mano profilis" description="Asmeninė informacija, slaptažodis ir teisės." />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          <Card>
            <CardHeader title="Asmeninė informacija" icon={<UserRound className="size-4" aria-hidden />} />
            <CardBody className="p-5">
              <ProfileForm defaults={{ first_name: profile.first_name, last_name: profile.last_name, class_name: profile.class_name, email: profile.email }} />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Slaptažodis" description="Saugumo sumetimais reikės įvesti dabartinį slaptažodį." icon={<KeyRound className="size-4" aria-hidden />} />
            <CardBody className="p-5">
              <PasswordForm email={profile.email} />
            </CardBody>
          </Card>
        </div>
        <aside className="space-y-5">
          <Card>
            <CardBody className="flex items-center gap-3 p-5">
              <Avatar person={profile} size="lg" />
              <div className="min-w-0">
                <p className="font-semibold text-ink">{fullName(profile)}</p>
                <p className="truncate text-sm text-muted">{profile.email}</p>
              </div>
            </CardBody>
            <dl className="space-y-3 border-t border-border px-5 py-4 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Vaidmuo</dt>
                <dd><Badge tone="accent">{ROLE_LABEL[profile.role]}</Badge></dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Komitetas</dt>
                <dd>{c ? <CommitteeBadge name={c.name} color={c.color} /> : <span className="text-ink-2">Nepriskirtas</span>}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Būsena</dt>
                <dd><Badge tone="success">{STATUS_LABEL[profile.status]}</Badge></dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Narys nuo</dt>
                <dd className="text-ink-2">{formatDate(profile.approved_at ?? profile.created_at)}</dd>
              </div>
            </dl>
          </Card>
          <Card>
            <CardHeader title="Mano lankomumas" description={`Dalyvavimas ${totals.rate === null ? "—" : `${totals.rate}%`} · tikslas ${period.goal}%`} action={<ButtonLink href="/attendance" variant="ghost" size="sm">Istorija</ButtonLink>} />
            <CardBody>
              <AttendanceBar counts={totals} unmarked={totals.unmarked} />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Mano teisės" icon={<ShieldCheck className="size-4" aria-hidden />} />
            <CardBody>
              <ul className="space-y-2 text-sm text-ink-2">
                {ROLE_DESCRIPTION[profile.role].map((d) => (
                  <li key={d} className="flex gap-2">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
                    {d}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-muted">Vaidmenį ir komitetą keičia tik administratorius.</p>
            </CardBody>
          </Card>
        </aside>
      </div>
    </>
  );
}
