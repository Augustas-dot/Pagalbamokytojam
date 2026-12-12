import type { Metadata } from "next";
import { BarChart3, CheckCircle2, ClipboardCheck, Download } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { committeeMap } from "@/lib/data";
import { eventCounts, resolvePeriod } from "@/lib/stats";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { EventItem } from "@/components/meetings/event-item";

export const metadata: Metadata = { title: "Lankomumo valdymas" };

export default async function AdminAttendancePage() {
  const supabase = await createClient();
  const [committees, period] = await Promise.all([committeeMap(), resolvePeriod({})]);
  const now = new Date().toISOString();
  const { data } = await supabase
    .from("events")
    .select("*")
    .eq("track_attendance", true)
    .lte("starts_at", now)
    .gte("starts_at", period.fromUtc)
    .order("starts_at", { ascending: false })
    .limit(200);
  const events = data ?? [];
  const counts = await eventCounts(events.map((e) => e.id));
  const incomplete = events.filter((e) => {
    const c = counts.get(e.id);
    return c && c.marked < c.expected;
  });
  const complete = events.filter((e) => !incomplete.includes(e)).slice(0, 10);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <ButtonLink href="/attendance" variant="secondary" size="sm">
          <BarChart3 className="size-4" aria-hidden />
          Statistika ir filtrai
        </ButtonLink>
        <ButtonLink href={`/api/attendance/export?kind=summary&from=${period.from}&to=${period.to}`} variant="secondary" size="sm" prefetch={false}>
          <Download className="size-4" aria-hidden />
          Suvestinė CSV
        </ButtonLink>
        <ButtonLink href={`/api/attendance/export?kind=records&from=${period.from}&to=${period.to}`} variant="secondary" size="sm" prefetch={false}>
          <Download className="size-4" aria-hidden />
          Visi įrašai CSV
        </ButtonLink>
      </div>
      <Card>
        <CardHeader title="Nepilnai pažymėti susirinkimai" description="Šiais mokslo metais įvykę susirinkimai, kuriuose pažymėti ne visi dalyviai" icon={<ClipboardCheck className="size-4" aria-hidden />} />
        {incomplete.length ? (
          <ul className="divide-y divide-border">
            {incomplete.map((e) => {
              const c = counts.get(e.id)!;
              return <EventItem key={e.id} event={e} committees={committees} extra={<Badge tone="warning">Pažymėta {c.marked}/{c.expected}</Badge>} />;
            })}
          </ul>
        ) : (
          <EmptyState icon={CheckCircle2} title="Visas lankomumas pažymėtas" className="py-8" />
        )}
      </Card>
      {complete.length ? (
        <Card>
          <CardHeader title="Neseniai pažymėti" description="Galite atidaryti susirinkimą ir pataisyti įrašus" />
          <ul className="divide-y divide-border">
            {complete.map((e) => {
              const c = counts.get(e.id);
              return <EventItem key={e.id} event={e} committees={committees} extra={c ? <Badge tone="success">Pažymėta {c.marked}/{c.expected}</Badge> : null} />;
            })}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
