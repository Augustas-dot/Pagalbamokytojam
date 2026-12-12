import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  CalendarDays,
  CalendarPlus,
  ClipboardCheck,
  Download,
  Megaphone,
  PenSquare,
  Percent,
  UserCheck,
  Users,
} from "lucide-react";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { committeeMap, profileNames } from "@/lib/data";
import { attendanceSummary, eventCounts, resolvePeriod, totalsOf } from "@/lib/stats";
import { ROLE_LABEL, can, isAdmin, isLeader } from "@/lib/roles";
import { daysAgoIso, formatDate, formatWeekday, fullName } from "@/lib/format";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge, CommitteeBadge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { EventItem } from "@/components/meetings/event-item";
import { AnnouncementCard } from "@/components/announcements/announcement-card";
import { AttendanceBar } from "@/components/charts/attendance-bar";

export const metadata: Metadata = { title: "Pagrindinis skydas" };

function greeting() {
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Vilnius", hour: "numeric", hour12: false }).format(new Date()));
  if (h < 11) return "Labas rytas";
  if (h < 18) return "Laba diena";
  return "Labas vakaras";
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string; password?: string }> }) {
  const sp = await searchParams;
  const profile = await requireMember();
  const supabase = await createClient();
  const committees = await committeeMap();
  const committee = profile.committee_id ? committees.get(profile.committee_id) : undefined;
  const period = await resolvePeriod({});
  const now = new Date().toISOString();
  const leader = isLeader(profile);
  const coordinator = profile.role === "committee_coordinator";

  const [upcomingRes, announcementsRes, highlightsRes, recentPastRes, mySummary, pendingRes, activeRes] = await Promise.all([
    supabase.from("events").select("*").gte("ends_at", now).order("starts_at").limit(5),
    supabase.from("announcements").select("*").order("published_at", { ascending: false }).limit(4),
    supabase
      .from("announcements")
      .select("*")
      .in("priority", ["critical", "important"])
      .gte("published_at", daysAgoIso(30))
      .order("priority", { ascending: false })
      .order("published_at", { ascending: false })
      .limit(3),
    can.viewStats(profile)
      ? supabase.from("events").select("*").eq("track_attendance", true).lte("starts_at", now).gte("starts_at", daysAgoIso(21)).order("starts_at", { ascending: false }).limit(10)
      : Promise.resolve({ data: [] as never[] }),
    attendanceSummary({ fromUtc: period.fromUtc, toUtc: period.toUtc, profile: profile.id }),
    isAdmin(profile) ? supabase.from("profiles").select("id", { count: "exact", head: true }).eq("status", "pending") : Promise.resolve({ count: 0 }),
    leader ? supabase.from("profiles").select("id", { count: "exact", head: true }).eq("status", "active") : Promise.resolve({ count: 0 }),
  ]);

  const upcoming = upcomingRes.data ?? [];
  const announcements = announcementsRes.data ?? [];
  const highlights = highlightsRes.data ?? [];
  const me = mySummary[0];
  const myTotals = me ? totalsOf([me]) : null;

  // Susirinkimai, kuriuose dar trūksta lankomumo žymų (pagal tai, ką naudotojas gali žymėti)
  const recent = (recentPastRes.data ?? []).filter((e) => can.markAttendance(profile, e.committee_id));
  const counts = await eventCounts(recent.map((e) => e.id));
  const needsMarking = recent.filter((e) => {
    const c = counts.get(e.id);
    return c && c.marked < c.expected;
  });

  // Komiteto / tarybos lankomumas (koordinatoriui – savo komitetas; vadovybei – visa taryba)
  let groupTotals = null as ReturnType<typeof totalsOf> | null;
  if (leader || (coordinator && profile.committee_id)) {
    const rows = await attendanceSummary({ fromUtc: period.fromUtc, toUtc: period.toUtc, committee: leader ? null : profile.committee_id });
    groupTotals = totalsOf(rows);
  }

  const authors = await profileNames(announcements.concat(highlights).map((a) => a.author_id));
  const authorName = (id: string | null) => (id && authors.get(id) ? fullName(authors.get(id)) : "Mokinių taryba");
  const pendingCount = pendingRes.count ?? 0;

  const quick = [
    can.createEvents(profile) && { href: "/meetings/new", label: "Naujas susirinkimas", Icon: CalendarPlus },
    can.viewStats(profile) && { href: needsMarking[0] ? `/meetings/${needsMarking[0].id}#lankomumas` : "/meetings?view=list&scope=past", label: "Žymėti lankomumą", Icon: ClipboardCheck },
    can.postAnnouncements(profile) && { href: "/announcements/new", label: "Naujas pranešimas", Icon: PenSquare },
    isAdmin(profile) && { href: "/admin/pending", label: `Tvirtinti narius${pendingCount ? ` (${pendingCount})` : ""}`, Icon: UserCheck },
    can.viewStats(profile) && { href: "/attendance", label: "Lankomumo statistika", Icon: Download },
    !can.viewStats(profile) && { href: "/attendance", label: "Mano lankomumas", Icon: ClipboardCheck },
    { href: "/meetings", label: "Kalendorius", Icon: CalendarDays },
  ].filter(Boolean) as { href: string; label: string; Icon: typeof Users }[];

  return (
    <div className="space-y-6">
      {sp.denied ? <Alert tone="warning">Neturite teisių peržiūrėti to puslapio.</Alert> : null}
      {sp.password ? <Alert tone="success">Slaptažodis pakeistas.</Alert> : null}

      {/* Sveikinimas */}
      <section className="animate-rise">
        <p className="text-sm text-muted capitalize">
          {formatWeekday(new Date())}, {formatDate(new Date())}
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-[28px]">
          {greeting()}, {profile.first_name}!
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Badge tone="accent">{ROLE_LABEL[profile.role]}</Badge>
          {committee ? <CommitteeBadge name={committee.name} color={committee.color} /> : <Badge>Komitetas nepriskirtas</Badge>}
        </div>
      </section>

      {isAdmin(profile) && pendingCount > 0 ? (
        <Alert tone="warning" title={`Laukia patvirtinimo: ${pendingCount}`}>
          Yra naujų registracijų. <Link href="/admin/pending">Peržiūrėti prašymus</Link>
        </Alert>
      ) : null}

      {/* Rodikliai */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Mano lankomumas"
          value={myTotals?.rate !== null && myTotals?.rate !== undefined ? `${myTotals.rate}%` : "—"}
          hint={myTotals ? `${myTotals.present + myTotals.late} iš ${myTotals.present + myTotals.late + myTotals.absent} pažymėtų · nuo ${formatDate(period.from)}` : "Nėra duomenų"}
          icon={Percent}
          tone={myTotals?.rate == null ? "neutral" : myTotals.rate >= period.goal ? "success" : "warning"}
          href="/attendance"
        />
        <StatCard
          label="Artimiausias susirinkimas"
          value={upcoming[0] ? <span className="text-xl">{formatDate(upcoming[0].starts_at)}</span> : "—"}
          hint={upcoming[0]?.title ?? "Suplanuotų susirinkimų nėra"}
          icon={CalendarDays}
          tone="accent"
          href={upcoming[0] ? `/meetings/${upcoming[0].id}` : "/meetings"}
        />
        {groupTotals ? (
          <StatCard
            label={leader ? "Tarybos lankomumas" : "Komiteto lankomumas"}
            value={groupTotals.rate !== null ? `${groupTotals.rate}%` : "—"}
            hint={`Tikslas ${period.goal}% · nuo ${formatDate(period.from)}`}
            icon={ClipboardCheck}
            tone={groupTotals.rate == null ? "neutral" : groupTotals.rate >= period.goal ? "success" : "warning"}
            href="/attendance"
          />
        ) : (
          <StatCard label="Naujausi pranešimai" value={announcements.length} hint="Matomi jums" icon={Megaphone} href="/announcements" />
        )}
        {isAdmin(profile) ? (
          <StatCard label="Laukia patvirtinimo" value={pendingCount} hint={`Aktyvių narių: ${activeRes.count ?? 0}`} icon={UserCheck} tone={pendingCount ? "warning" : "neutral"} href="/admin/pending" />
        ) : leader ? (
          <StatCard label="Aktyvūs nariai" value={activeRes.count ?? 0} hint="Visa taryba" icon={Users} href="/members" />
        ) : (
          <StatCard label="Laukia žymėjimo" value={can.viewStats(profile) ? needsMarking.length : (myTotals?.unmarked ?? 0)} hint={can.viewStats(profile) ? "Susirinkimai be pilno lankomumo" : "Mano nežymėti susirinkimai"} icon={AlertTriangle} tone="neutral" href={can.viewStats(profile) ? "/meetings?view=list&scope=past" : "/attendance"} />
        )}
      </div>

      {/* Svarbiausios aktualijos */}
      {highlights.length ? (
        <section aria-labelledby="highlights" className="space-y-3">
          <h2 id="highlights" className="text-[15px] font-semibold">Svarbiausios aktualijos</h2>
          <div className="grid gap-3 lg:grid-cols-3">
            {highlights.map((a) => (
              <AnnouncementCard key={a.id} a={a} author={authorName(a.author_id)} committees={committees} compact />
            ))}
          </div>
        </section>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Artimiausi susirinkimai" description="Jums aktualūs susirinkimai ir veiklos" action={<Link href="/meetings" className="text-sm font-medium text-accent hover:text-accent-hover">Kalendorius</Link>} />
            {upcoming.length ? (
              <ul className="divide-y divide-border">
                {upcoming.map((e) => (
                  <EventItem key={e.id} event={e} committees={committees} />
                ))}
              </ul>
            ) : (
              <EmptyState icon={CalendarDays} title="Artimiausių susirinkimų nėra" description="Kai bus suplanuotas susirinkimas, jis atsiras čia." />
            )}
          </Card>

          {can.viewStats(profile) ? (
            <Card>
              <CardHeader title="Laukia lankomumo žymėjimo" description="Pastarųjų 3 savaičių susirinkimai, kuriuose pažymėti ne visi dalyviai" />
              {needsMarking.length ? (
                <ul className="divide-y divide-border">
                  {needsMarking.slice(0, 5).map((e) => {
                    const c = counts.get(e.id)!;
                    return <EventItem key={e.id} event={e} committees={committees} extra={<Badge tone="warning">Pažymėta {c.marked}/{c.expected}</Badge>} />;
                  })}
                </ul>
              ) : (
                <EmptyState icon={ClipboardCheck} title="Viskas pažymėta" description="Visų pastarųjų susirinkimų lankomumas užpildytas." />
              )}
            </Card>
          ) : null}

          <section aria-labelledby="news" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 id="news" className="text-[15px] font-semibold">Naujausi pranešimai</h2>
              <Link href="/announcements" className="text-sm font-medium text-accent hover:text-accent-hover">Visi pranešimai</Link>
            </div>
            {announcements.length ? (
              <div className="grid gap-3 md:grid-cols-2">
                {announcements.map((a) => (
                  <AnnouncementCard key={a.id} a={a} author={authorName(a.author_id)} committees={committees} compact />
                ))}
              </div>
            ) : (
              <Card>
                <EmptyState icon={Megaphone} title="Pranešimų dar nėra" />
              </Card>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader title="Greitosios funkcijos" />
            <CardBody className="grid gap-2">
              {quick.map(({ href, label, Icon }) => (
                <Link key={href + label} href={href} className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5 text-sm font-medium text-ink-2 transition-colors hover:border-accent/30 hover:bg-accent-soft hover:text-accent">
                  <Icon className="size-4" aria-hidden />
                  {label}
                </Link>
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Mano lankomumas" description={`Nuo ${formatDate(period.from)}`} />
            <CardBody>
              {myTotals && myTotals.meetings > 0 ? (
                <>
                  <p className="mb-3 text-sm text-muted">
                    Susirinkimų: <span className="font-semibold text-ink tabular-nums">{myTotals.meetings}</span>
                  </p>
                  <AttendanceBar counts={myTotals} unmarked={myTotals.unmarked} />
                </>
              ) : (
                <p className="text-sm text-muted">Dar nėra praėjusių susirinkimų su žymimu lankomumu.</p>
              )}
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}
