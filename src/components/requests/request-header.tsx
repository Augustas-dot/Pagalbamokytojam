import { CalendarClock, CalendarDays, Clock, MapPin } from "lucide-react";
import { StatusBadge, PriorityBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { CategoryIcon } from "./category-icon";
import { CATEGORY_META } from "@/lib/requests/categories";
import { describeDue, formatClock, formatDateTime, formatPlainDateLong } from "@/lib/format";
import { OPEN_STATUSES } from "@/lib/status";
import type { RequestRow } from "@/lib/types";

export function RequestHeader({ request, audience, teacherName }: { request: RequestRow; audience: "teacher" | "admin"; teacherName?: string }) {
  const due = OPEN_STATUSES.includes(request.status) ? describeDue(request.due_date) : null;
  const isEvent = request.category === "event";
  return (
    <div className="mb-6">
      <div className="flex items-start gap-4">
        <CategoryIcon category={request.category} className="hidden size-12 rounded-2xl sm:flex" iconClassName="size-6" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-muted">
            <span className="tabular-nums" data-testid="request-number">
              {request.request_number}
            </span>{" "}
            · {CATEGORY_META[request.category].label}
            {teacherName ? <> · {teacherName}</> : null}
          </p>
          <h1 className="mt-1 font-display text-[1.5rem] leading-tight font-bold tracking-[-0.025em] break-words text-ink sm:text-[1.85rem]">{request.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <StatusBadge status={request.status} audience={audience} />
            {audience === "admin" ? <PriorityBadge priority={request.priority} /> : request.priority === "high" || request.priority === "urgent" ? <Badge tone="warning">Skubi</Badge> : null}
            {due && due.tone !== "muted" ? <Badge tone={due.tone}>{due.text}</Badge> : null}
          </div>
        </div>
      </div>
      <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-2 rounded-2xl border border-border bg-surface px-4 py-3.5 text-sm shadow-xs sm:grid-cols-2 sm:px-5 lg:grid-cols-4">
        <div className="flex items-center gap-2">
          <Clock className="size-4 shrink-0 text-subtle" aria-hidden />
          <dt className="text-muted">Pateikta</dt>
          <dd className="font-medium text-ink">{formatDateTime(request.created_at)}</dd>
        </div>
        {isEvent ? (
          <>
            <div className="flex items-center gap-2">
              <CalendarDays className="size-4 shrink-0 text-subtle" aria-hidden />
              <dt className="text-muted">Renginys</dt>
              <dd className="font-medium text-ink">{formatPlainDateLong(request.event_date)}</dd>
            </div>
            <div className="flex items-center gap-2">
              <CalendarClock className="size-4 shrink-0 text-subtle" aria-hidden />
              <dt className="text-muted">Laikas</dt>
              <dd className="font-medium text-ink">
                {formatClock(request.event_start_time)}
                {request.event_end_time ? `–${formatClock(request.event_end_time)}` : ""}
              </dd>
            </div>
            {request.event_location ? (
              <div className="flex min-w-0 items-center gap-2">
                <MapPin className="size-4 shrink-0 text-subtle" aria-hidden />
                <dt className="sr-only">Vieta</dt>
                <dd className="truncate font-medium text-ink">{request.event_location}</dd>
              </div>
            ) : null}
          </>
        ) : (
          <div className="flex items-center gap-2">
            <CalendarClock className="size-4 shrink-0 text-subtle" aria-hidden />
            <dt className="text-muted">Terminas</dt>
            <dd className="font-medium text-ink">{request.due_date ? formatPlainDateLong(request.due_date) : "Nenurodytas"}</dd>
          </div>
        )}
        {request.completed_at ? (
          <div className="flex items-center gap-2">
            <dt className="text-muted">Atlikta</dt>
            <dd className="font-medium text-ink">{formatDateTime(request.completed_at)}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}
