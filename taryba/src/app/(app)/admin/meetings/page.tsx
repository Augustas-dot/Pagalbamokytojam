import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, Pencil, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { committeeMap } from "@/lib/data";
import { eventCounts } from "@/lib/stats";
import { EVENT_TYPE_LABEL } from "@/lib/roles";
import { formatShortDate, formatTimeRange } from "@/lib/format";
import { withParams } from "@/lib/url";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Segmented } from "@/components/ui/segmented";
import { Audience } from "@/components/meetings/audience";

export const metadata: Metadata = { title: "Susirinkimų valdymas" };

const PAGE_SIZE = 30;

export default async function AdminMeetingsPage({ searchParams }: { searchParams: Promise<{ scope?: string; page?: string }> }) {
  const sp = await searchParams;
  const scope = sp.scope === "past" ? "past" : "upcoming";
  const page = Math.max(1, Math.min(500, Number(sp.page) || 1));
  const supabase = await createClient();
  const committees = await committeeMap();
  const now = new Date().toISOString();
  const base = supabase.from("events").select("*", { count: "exact" });
  const q = scope === "upcoming" ? base.gte("ends_at", now).order("starts_at") : base.lt("ends_at", now).order("starts_at", { ascending: false });
  const { data, count } = await q.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const events = data ?? [];
  const counts = await eventCounts(events.filter((e) => e.track_attendance && e.starts_at <= now).map((e) => e.id));
  const total = count ?? 0;

  return (
    <Card>
      <CardHeader
        title="Susirinkimai"
        description={`Iš viso: ${total}`}
        className="flex-col sm:flex-row sm:items-center"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              label="Laikotarpis"
              items={[
                { href: "/admin/meetings", label: "Artėjantys", active: scope === "upcoming" },
                { href: "/admin/meetings?scope=past", label: "Praėję", active: scope === "past" },
              ]}
            />
            <ButtonLink href="/meetings/new" size="sm">
              <Plus className="size-4" aria-hidden />
              Naujas
            </ButtonLink>
          </div>
        }
      />
      {events.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-2 text-left text-xs text-muted">
                <th className="px-5 py-2.5 font-medium">Data</th>
                <th className="px-3 py-2.5 font-medium">Pavadinimas</th>
                <th className="px-3 py-2.5 font-medium">Auditorija</th>
                <th className="px-3 py-2.5 font-medium">Tipas</th>
                <th className="px-3 py-2.5 font-medium">Lankomumas</th>
                <th className="px-5 py-2.5 text-right font-medium">Veiksmai</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {events.map((e) => {
                const c = counts.get(e.id);
                return (
                  <tr key={e.id} className="hover:bg-surface-2">
                    <td className="px-5 py-2.5 whitespace-nowrap tabular-nums text-ink-2">
                      {formatShortDate(e.starts_at)} <span className="text-muted">{formatTimeRange(e.starts_at, e.ends_at)}</span>
                    </td>
                    <td className="px-3 py-2.5">
                      <Link href={`/meetings/${e.id}`} className="font-medium text-ink hover:text-accent">{e.title}</Link>
                    </td>
                    <td className="px-3 py-2.5"><Audience committeeId={e.committee_id} committees={committees} /></td>
                    <td className="px-3 py-2.5 text-ink-2">{EVENT_TYPE_LABEL[e.event_type]}</td>
                    <td className="px-3 py-2.5">
                      {!e.track_attendance ? (
                        <span className="text-xs text-muted">Nežymimas</span>
                      ) : c ? (
                        <Badge tone={c.expected > 0 && c.marked >= c.expected ? "success" : "warning"}>Pažymėta {c.marked}/{c.expected}</Badge>
                      ) : (
                        <span className="text-xs text-muted">Dar neįvyko</span>
                      )}
                    </td>
                    <td className="px-5 py-2.5 text-right">
                      <ButtonLink href={`/meetings/${e.id}/edit`} variant="ghost" size="sm" aria-label={`Redaguoti „${e.title}“`}>
                        <Pencil className="size-3.5" aria-hidden />
                        Redaguoti
                      </ButtonLink>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState icon={CalendarDays} title="Susirinkimų nėra" />
      )}
      {total > PAGE_SIZE ? (
        <div className="flex items-center justify-between border-t border-border px-5 py-3 text-sm text-muted">
          <span>Puslapis {page} iš {Math.ceil(total / PAGE_SIZE)}</span>
          <div className="flex gap-2">
            {page > 1 ? <ButtonLink size="sm" variant="secondary" href={withParams("/admin/meetings", { scope: sp.scope }, { page: page > 2 ? String(page - 1) : undefined })}>Ankstesnis</ButtonLink> : null}
            {page * PAGE_SIZE < total ? <ButtonLink size="sm" variant="secondary" href={withParams("/admin/meetings", { scope: sp.scope }, { page: String(page + 1) })}>Kitas</ButtonLink> : null}
          </div>
        </div>
      ) : null}
    </Card>
  );
}
