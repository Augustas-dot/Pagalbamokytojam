import { AlertOctagon, Megaphone, Star } from "lucide-react";
import type { Announcement, Committee } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { PRIORITY_LABEL } from "@/lib/roles";
import { formatDateTime } from "@/lib/format";
import { Audience } from "@/components/meetings/audience";
import { cn } from "@/lib/cn";

export function PriorityBadge({ priority }: { priority: Announcement["priority"] }) {
  if (priority === "critical")
    return (
      <Badge tone="danger">
        <AlertOctagon className="size-3.5" aria-hidden />
        {PRIORITY_LABEL.critical}
      </Badge>
    );
  if (priority === "important")
    return (
      <Badge tone="warning">
        <Star className="size-3.5" aria-hidden />
        {PRIORITY_LABEL.important}
      </Badge>
    );
  return null;
}

export function AnnouncementCard({
  a,
  author,
  committees,
  compact,
  actions,
}: {
  a: Announcement;
  author: string;
  committees: Map<number, Committee>;
  compact?: boolean;
  actions?: React.ReactNode;
}) {
  return (
    <article
      className={cn(
        "relative rounded-xl border bg-surface p-5 shadow-xs",
        a.priority === "critical" ? "border-danger/30" : a.priority === "important" ? "border-warning/30" : "border-border",
      )}
    >
      {a.priority !== "normal" ? <span className={cn("absolute inset-y-4 left-0 w-[3px] rounded-r", a.priority === "critical" ? "bg-danger" : "bg-warning")} aria-hidden /> : null}
      <div className="flex flex-wrap items-center gap-1.5">
        <PriorityBadge priority={a.priority} />
        <Audience committeeId={a.committee_id} committees={committees} />
      </div>
      <h3 className="mt-2.5 text-[16px] font-semibold text-ink">{a.title}</h3>
      <p className={cn("mt-1.5 text-[14px] leading-relaxed whitespace-pre-line text-ink-2", compact && "line-clamp-3")}>{a.body}</p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-[13px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <Megaphone className="size-3.5" aria-hidden />
          {author} · {formatDateTime(a.published_at)}
          {a.updated_at && new Date(a.updated_at).getTime() - new Date(a.published_at).getTime() > 60000 ? " · redaguota" : ""}
        </span>
        {actions ? <div className="flex items-center gap-1.5">{actions}</div> : null}
      </div>
    </article>
  );
}
