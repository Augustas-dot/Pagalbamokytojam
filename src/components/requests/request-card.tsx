import Link from "next/link";
import { CalendarClock, ChevronRight, MessageCircle } from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { CategoryIcon } from "./category-icon";
import { CATEGORY_META } from "@/lib/requests/categories";
import { describeDue, formatDate, formatPlainDate } from "@/lib/format";
import type { RequestListItem } from "@/lib/queries";
import { OPEN_STATUSES } from "@/lib/status";

/** Užklausos kortelė mokytojo sąrašuose. */
export function RequestCard({ request, href }: { request: RequestListItem; href: string }) {
  const due = OPEN_STATUSES.includes(request.status) ? describeDue(request.due_date) : null;
  return (
    <Link
      href={href}
      className="group flex items-start gap-4 rounded-2xl border border-border bg-surface p-4 shadow-xs transition-[border-color,box-shadow,transform] hover:-translate-y-px hover:border-border-strong hover:shadow-md sm:p-5"
    >
      <CategoryIcon category={request.category} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-xs font-medium text-subtle tabular-nums">{request.request_number}</span>
          <span className="text-xs text-subtle" aria-hidden>
            ·
          </span>
          <span className="text-xs font-medium text-muted">{CATEGORY_META[request.category].short}</span>
        </div>
        <h3 className="mt-1 truncate font-semibold text-ink group-hover:text-accent">{request.title}</h3>
        <dl className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.8rem] text-muted">
          <div className="flex items-center gap-1">
            <dt className="sr-only">Pateikta</dt>
            <dd>Pateikta {formatDate(request.created_at)}</dd>
          </div>
          {request.due_date ? (
            <div className="flex items-center gap-1">
              <CalendarClock className="size-3.5" aria-hidden />
              <dt className="sr-only">{request.category === "event" ? "Renginio data" : "Terminas"}</dt>
              <dd>
                {request.category === "event" ? "Renginys" : "Terminas"} {formatPlainDate(request.due_date)}
              </dd>
            </div>
          ) : null}
        </dl>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <StatusBadge status={request.status} size="sm" />
          {due && due.tone !== "muted" ? (
            <Badge tone={due.tone} size="sm">
              {due.text}
            </Badge>
          ) : null}
          {request.unread ? (
            <Badge tone="accent" size="sm">
              <MessageCircle className="inline size-3" aria-hidden /> {request.unread} {request.unread === 1 ? "nauja žinutė" : "naujos žinutės"}
            </Badge>
          ) : null}
        </div>
      </div>
      <span className="mt-1 hidden items-center gap-1 self-center rounded-lg px-2.5 py-1.5 text-sm font-medium text-accent sm:flex">
        Peržiūrėti
        <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
      <ChevronRight className="mt-1 size-5 self-center text-subtle sm:hidden" aria-hidden />
    </Link>
  );
}
