import Link from "next/link";
import { ChevronRight, Clock, MapPin } from "lucide-react";
import type { Committee, EventRow } from "@/lib/types";
import { EVENT_TYPE_LABEL } from "@/lib/roles";
import { formatShortDate, formatTimeRange, formatWeekday, relativeDays, vilniusParts } from "@/lib/format";
import { Audience } from "./audience";

const MONTHS = ["Sau", "Vas", "Kov", "Bal", "Geg", "Bir", "Lie", "Rgp", "Rgs", "Spl", "Lap", "Grd"];

export function DateBlock({ iso, muted }: { iso: string; muted?: boolean }) {
  const p = vilniusParts(new Date(iso));
  return (
    <div className={`grid w-12 shrink-0 place-items-center rounded-lg border py-1.5 text-center ${muted ? "border-border bg-surface-2 text-muted" : "border-accent/20 bg-accent-soft text-accent"}`}>
      <span className="text-[11px] font-semibold uppercase">{MONTHS[p.month - 1]}</span>
      <span className="text-lg leading-none font-semibold tabular-nums">{p.day}</span>
    </div>
  );
}

export function EventItem({ event, committees, extra }: { event: EventRow; committees: Map<number, Committee>; extra?: React.ReactNode }) {
  const past = new Date(event.ends_at) < new Date();
  const rel = relativeDays(event.starts_at);
  return (
    <li>
      <Link href={`/meetings/${event.id}`} className="group flex items-center gap-3.5 px-5 py-3.5 transition-colors hover:bg-surface-2">
        <DateBlock iso={event.starts_at} muted={past} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="truncate font-medium text-ink">{event.title}</p>
            {rel && !past ? <span className="text-xs font-medium text-accent">{rel}</span> : null}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" aria-hidden />
              <span className="capitalize">{formatWeekday(event.starts_at)}</span>, {formatShortDate(event.starts_at)} · {formatTimeRange(event.starts_at, event.ends_at)}
            </span>
            {event.location ? (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" aria-hidden />
                {event.location}
              </span>
            ) : null}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Audience committeeId={event.committee_id} committees={committees} />
            <span className="text-xs text-subtle">{EVENT_TYPE_LABEL[event.event_type]}</span>
            {extra}
          </div>
        </div>
        <ChevronRight className="size-4 shrink-0 text-subtle transition-transform group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </li>
  );
}
