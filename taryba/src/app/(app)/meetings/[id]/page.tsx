import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarClock, ClipboardCheck, Clock, Info, MapPin, Pencil, Trash2, User } from "lucide-react";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { committeeMap, profileNames } from "@/lib/data";
import { isExpectedAttendee } from "@/lib/events";
import { EVENT_TYPE_LABEL, can, isCoordinator } from "@/lib/roles";
import { formatDate, formatDateTime, formatTimeRange, formatWeekday, fullName, toDateInput, todayVilnius } from "@/lib/format";
import { deleteEvent } from "@/server/events";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { EmptyState } from "@/components/ui/empty-state";
import { Audience } from "@/components/meetings/audience";
import { DateBlock } from "@/components/meetings/event-item";
import { StatusChip } from "@/components/attendance/status-chip";
import { AttendanceBar } from "@/components/charts/attendance-bar";
import { AttendanceMarker, type MarkerRow } from "@/components/attendance/attendance-marker";

export const metadata: Metadata = { title: "Susirinkimas" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function MeetingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string; updated?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!UUID.test(id)) notFound();
  const profile = await requireMember();
  const supabase = await createClient();
  const { data: event } = await supabase.from("events").select("*").eq("id", id).maybeSingle();
  if (!event) notFound();

  const committees = await committeeMap();
  const canManage = can.manageEvent(profile, event.committee_id);
  const canMark = event.track_attendance && can.markAttendance(profile, event.committee_id);
  const started = toDateInput(event.starts_at) <= todayVilnius();
  const past = new Date(event.ends_at) < new Date();

  // Dalyviai ir lankomumas (RLS riboja, ką naudotojas mato)
  let rows: MarkerRow[] = [];
  let hiddenCount = 0;
  if (canMark) {
    let pq = supabase.from("profiles").select("id, first_name, last_name, class_name, role, committee_id, status").eq("status", "active");
    if (event.committee_id !== null) pq = pq.eq("committee_id", event.committee_id);
    const [{ data: people }, { data: att }] = await Promise.all([
      pq.order("last_name").order("first_name"),
      supabase.from("attendance").select("*").eq("event_id", event.id),
    ]);
    const expected = (people ?? []).filter((p) => isExpectedAttendee(event.committee_id, p));
    const markable = expected.filter((p) => can.markMember(profile, p.committee_id));
    hiddenCount = isCoordinator(profile) ? 0 : expected.length - markable.length;
    const attMap = new Map((att ?? []).map((a) => [a.profile_id, a]));
    const markers = await profileNames((att ?? []).map((a) => a.marked_by));
    rows = markable.map((p) => {
      const a = attMap.get(p.id);
      const c = p.committee_id ? committees.get(p.committee_id) : undefined;
      return {
        id: p.id,
        first_name: p.first_name,
        last_name: p.last_name,
        class_name: p.class_name,
        committee: c ? { name: c.name, color: c.color } : null,
        status: a?.status ?? "unmarked",
        note: a?.note ?? "",
        markedBy: a?.marked_by ? fullName(markers.get(a.marked_by)) : null,
        markedAt: a ? a.marked_at : null,
      };
    });
  }

  const { data: own } = event.track_attendance
    ? await supabase.from("attendance").select("*").eq("event_id", event.id).eq("profile_id", profile.id).maybeSingle()
    : { data: null };
  const amExpected = isExpectedAttendee(event.committee_id, profile);
  const authorNames = await profileNames([event.created_by, event.updated_by]);

  const counts = { present: 0, late: 0, excused: 0, absent: 0 };
  for (const r of rows) if (r.status !== "unmarked") counts[r.status]++;
  const markerKey = rows.map((r) => `${r.id}:${r.status}:${r.markedAt ?? ""}:${r.note}`).join("|");

  return (
    <>
      <PageHeader
        title={event.title}
        back={{ href: "/meetings", label: "Susirinkimai" }}
        description={
          <span className="flex flex-wrap items-center gap-1.5">
            <Audience committeeId={event.committee_id} committees={committees} />
            <Badge>{EVENT_TYPE_LABEL[event.event_type]}</Badge>
            {past ? <Badge>Įvyko</Badge> : <Badge tone="accent">Artėjantis</Badge>}
          </span>
        }
        actions={
          canManage ? (
            <>
              <ButtonLink href={`/meetings/${event.id}/edit`} variant="secondary" size="sm">
                <Pencil className="size-4" aria-hidden />
                Redaguoti
              </ButtonLink>
              <ConfirmAction
                action={deleteEvent.bind(null, event.id)}
                title="Ištrinti susirinkimą?"
                description="Bus ištrintas susirinkimas ir visi jo lankomumo įrašai. Šio veiksmo atšaukti negalima."
                confirmLabel="Ištrinti"
              >
                <Trash2 className="size-4" aria-hidden />
                Ištrinti
              </ConfirmAction>
            </>
          ) : null
        }
      />
      {sp.created ? <Alert tone="success" className="mb-4">Susirinkimas sukurtas.</Alert> : null}
      {sp.updated ? <Alert tone="success" className="mb-4">Pakeitimai išsaugoti.</Alert> : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <Card>
            <CardBody className="flex gap-4 p-5">
              <DateBlock iso={event.starts_at} muted={past} />
              <dl className="grid flex-1 gap-3 text-sm sm:grid-cols-2">
                <div className="flex items-start gap-2">
                  <CalendarClock className="mt-0.5 size-4 text-muted" aria-hidden />
                  <div>
                    <dt className="sr-only">Data</dt>
                    <dd className="font-medium text-ink">
                      <span className="capitalize">{formatWeekday(event.starts_at)}</span>, {formatDate(event.starts_at)}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="mt-0.5 size-4 text-muted" aria-hidden />
                  <div>
                    <dt className="sr-only">Laikas</dt>
                    <dd className="font-medium text-ink">{formatTimeRange(event.starts_at, event.ends_at)}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 size-4 text-muted" aria-hidden />
                  <div>
                    <dt className="sr-only">Vieta</dt>
                    <dd className={event.location ? "font-medium text-ink" : "text-muted"}>{event.location || "Vieta nenurodyta"}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <ClipboardCheck className="mt-0.5 size-4 text-muted" aria-hidden />
                  <div>
                    <dt className="sr-only">Lankomumas</dt>
                    <dd className="text-ink-2">{event.track_attendance ? "Lankomumas žymimas" : "Lankomumas nežymimas"}</dd>
                  </div>
                </div>
              </dl>
            </CardBody>
            {event.description ? (
              <div className="border-t border-border px-5 py-4">
                <h2 className="mb-1.5 text-sm font-semibold text-ink">Aprašymas</h2>
                <p className="text-[15px] leading-relaxed whitespace-pre-line text-ink-2">{event.description}</p>
              </div>
            ) : null}
          </Card>

          {canMark ? (
            <Card>
              <CardHeader
                title="Lankomumo žymėjimas"
                description={
                  isCoordinator(profile)
                    ? "Žymite savo komiteto narių lankomumą."
                    : event.committee_id === null
                      ? "Visi aktyvūs tarybos nariai."
                      : "Visi šio komiteto nariai."
                }
              />
              {rows.length ? (
                <AttendanceMarker
                  key={markerKey}
                  eventId={event.id}
                  rows={rows}
                  disabledReason={started ? undefined : "Lankomumą galėsite žymėti nuo susirinkimo dienos."}
                />
              ) : (
                <EmptyState icon={User} title="Dalyvių nėra" description="Šiam susirinkimui nepriskirta aktyvių narių." />
              )}
              {hiddenCount > 0 ? <p className="border-t border-border px-5 py-3 text-xs text-muted">Kiti {hiddenCount} dalyviai nerodomi, nes jų lankomumo žymėti negalite.</p> : null}
            </Card>
          ) : null}
        </div>

        <aside className="space-y-5">
          {event.track_attendance && amExpected ? (
            <Card>
              <CardHeader title="Mano lankomumas" />
              <CardBody>
                {own ? (
                  <div className="space-y-2">
                    <StatusChip status={own.status} />
                    {own.note ? <p className="text-sm text-ink-2">„{own.note}“</p> : null}
                    <p className="text-xs text-muted">Pažymėta {formatDateTime(own.marked_at)}</p>
                  </div>
                ) : (
                  <p className="text-sm text-muted">{started ? "Lankomumas dar nepažymėtas." : "Lankomumas bus pažymėtas susirinkimo dieną."}</p>
                )}
              </CardBody>
            </Card>
          ) : null}

          {canMark && rows.length ? (
            <Card>
              <CardHeader title="Suvestinė" description={`Pažymėta ${rows.filter((r) => r.status !== "unmarked").length} iš ${rows.length}`} />
              <CardBody>
                <AttendanceBar counts={counts} unmarked={rows.filter((r) => r.status === "unmarked").length} />
              </CardBody>
            </Card>
          ) : null}

          <Card>
            <CardHeader title="Informacija" icon={<Info className="size-4" aria-hidden />} />
            <CardBody className="space-y-2 text-sm">
              <p className="text-muted">
                Sukūrė <span className="text-ink-2">{fullName(authorNames.get(event.created_by ?? ""))}</span>, {formatDateTime(event.created_at)}
              </p>
              {event.updated_by && event.updated_at !== event.created_at ? (
                <p className="text-muted">
                  Paskutinį kartą keitė <span className="text-ink-2">{fullName(authorNames.get(event.updated_by))}</span>, {formatDateTime(event.updated_at)}
                </p>
              ) : null}
            </CardBody>
          </Card>
        </aside>
      </div>
    </>
  );
}
