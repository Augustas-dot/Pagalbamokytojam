import { Bell, CalendarClock, CheckCircle2, FileUp, Inbox, MessageCircle, PencilLine, RefreshCw, UserPlus, XCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { formatDateTime, formatRelative } from "@/lib/format";
import type { NotificationRow } from "@/lib/types";
import { cn } from "@/lib/cn";
import { deleteReadNotifications, markAllNotificationsRead, openNotification } from "@/server/actions/notifications";

function iconFor(type: string) {
  if (type.startsWith("message")) return MessageCircle;
  if (type === "deliverable_uploaded") return FileUp;
  if (type === "status_completed" || type === "request_accepted") return CheckCircle2;
  if (type === "status_cancelled" || type === "request_cancelled") return XCircle;
  if (type === "revision_requested") return PencilLine;
  if (type === "event_upcoming") return CalendarClock;
  if (type === "account_pending") return UserPlus;
  if (type === "request_new" || type === "request_submitted") return Inbox;
  if (type.startsWith("status_")) return RefreshCw;
  return Bell;
}

export function NotificationList({ items }: { items: NotificationRow[] }) {
  const unread = items.filter((n) => !n.is_read).length;
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">{unread ? `Neperskaitytų pranešimų: ${unread}` : "Visi pranešimai perskaityti."}</p>
        <div className="flex flex-wrap gap-2">
          {unread ? (
            <form action={markAllNotificationsRead}>
              <Button type="submit" variant="secondary" size="sm">
                Pažymėti visus kaip perskaitytus
              </Button>
            </form>
          ) : null}
          {items.length - unread > 0 ? (
            <form action={deleteReadNotifications}>
              <Button type="submit" variant="ghost" size="sm">
                Išvalyti perskaitytus
              </Button>
            </form>
          ) : null}
        </div>
      </div>
      {items.length === 0 ? (
        <Card>
          <EmptyState icon={<Bell />} title="Pranešimų nėra" description="Čia matysite naujienas apie savo užklausas: atsakymus, būsenos pasikeitimus ir įkeltus rezultatus." />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-border">
            {items.map((n) => {
              const Icon = iconFor(n.type);
              return (
                <li key={n.id}>
                  <form action={openNotification}>
                    <input type="hidden" name="id" value={n.id} />
                    <button type="submit" className={cn("flex w-full items-start gap-3.5 px-4 py-4 text-left transition-colors hover:bg-surface-2 sm:px-5", !n.is_read && "bg-accent-soft/40")}>
                      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", n.is_read ? "bg-surface-3 text-muted" : "bg-accent text-white")} aria-hidden>
                        <Icon className="size-[18px]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-3">
                          <span className={cn("text-[0.93rem] break-words", n.is_read ? "font-medium text-ink-2" : "font-semibold text-ink")}>{n.title}</span>
                          <time dateTime={n.created_at} title={formatDateTime(n.created_at)} className="shrink-0 text-xs text-muted">
                            {formatRelative(n.created_at)}
                          </time>
                        </span>
                        {n.content ? <span className="mt-0.5 block truncate text-sm text-muted">{n.content}</span> : null}
                        {!n.is_read ? <span className="sr-only">(neperskaitytas)</span> : null}
                      </span>
                      {!n.is_read ? <span className="mt-2 size-2 shrink-0 rounded-full bg-accent" aria-hidden /> : null}
                    </button>
                  </form>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </>
  );
}
