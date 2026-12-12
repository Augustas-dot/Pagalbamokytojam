import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClock, Download, Inbox, Search } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { PriorityBadge } from "@/components/ui/status-badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { CategoryIcon } from "@/components/requests/category-icon";
import { AutoSubmitForm } from "@/components/admin/auto-submit-form";
import { QuickStatus } from "@/components/admin/quick-status";
import { requireAdminPage } from "@/lib/auth";
import { parseFilters, queryAdminRequests } from "@/lib/admin-requests";
import { CATEGORY_META, CATEGORY_ORDER } from "@/lib/requests/categories";
import { OPEN_STATUSES, STATUS_ORDER, statusLabel } from "@/lib/status";
import { describeDue, formatDate, formatPlainDate } from "@/lib/format";
import { unreadByRequest } from "@/lib/queries";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Užklausos" };

const selectCls =
  "h-10 rounded-xl border border-border bg-surface px-3 pr-8 text-sm text-ink shadow-xs hover:border-border-strong focus:border-accent focus:ring-4 focus:ring-[var(--accent-ring)] focus:outline-none";

export default async function AdminRequestsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const admin = await requireAdminPage();
  const filters = parseFilters(await searchParams);
  const rows = await queryAdminRequests(filters);
  const owners = new Map(rows.map((r) => [r.id, r.user_id]));
  const unread = await unreadByRequest(rows.map((r) => r.id), admin.id, true, owners);

  const exportQuery = new URLSearchParams(Object.entries(filters).filter(([, v]) => v) as [string, string][]).toString();
  const hasFilters = filters.q || filters.category || filters.due || filters.teacher || filters.status !== "open";

  return (
    <>
      <PageHeader
        title="Užklausos"
        description="Visos mokytojų užklausos: paieška, filtrai ir greitas būsenos keitimas."
        actions={
          <ButtonLink href={`/api/admin/export?${exportQuery}`} variant="secondary" prefetch={false}>
            <Download className="size-4" aria-hidden />
            Eksportuoti CSV
          </ButtonLink>
        }
      />

      <Card className="mb-5 p-3 sm:p-4">
        <AutoSubmitForm action="/admin/requests" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(220px,1fr)_auto_auto_auto_auto]">
          {filters.teacher ? <input type="hidden" name="teacher" value={filters.teacher} /> : null}
          <label className="relative block">
            <span className="sr-only">Paieška</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" aria-hidden />
            <input
              type="search"
              name="q"
              defaultValue={filters.q}
              placeholder="Numeris, pavadinimas ar mokytojas"
              className={cn(selectCls, "w-full pl-9")}
            />
          </label>
          <label>
            <span className="sr-only">Būsena</span>
            <select name="status" defaultValue={filters.status} className={cn(selectCls, "w-full")}>
              <option value="open">Neužbaigtos</option>
              <option value="all">Visos būsenos</option>
              <option value="active">Vykdomos</option>
              <option value="waiting">Laukia mokytojo</option>
              {STATUS_ORDER.map((s) => (
                <option key={s} value={s}>
                  {statusLabel(s, "admin")}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Kategorija</span>
            <select name="category" defaultValue={filters.category} className={cn(selectCls, "w-full")}>
              <option value="">Visos kategorijos</option>
              {CATEGORY_ORDER.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_META[c].short}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Terminas</span>
            <select name="due" defaultValue={filters.due} className={cn(selectCls, "w-full")}>
              <option value="">Bet koks terminas</option>
              <option value="overdue">Vėluojančios</option>
              <option value="today">Šiandien</option>
              <option value="week">Per 7 dienas</option>
              <option value="none">Be termino</option>
            </select>
          </label>
          <label>
            <span className="sr-only">Rikiavimas</span>
            <select name="sort" defaultValue={filters.sort} className={cn(selectCls, "w-full")}>
              <option value="newest">Naujausios</option>
              <option value="oldest">Seniausios</option>
              <option value="due">Pagal terminą</option>
              <option value="priority">Pagal prioritetą</option>
            </select>
          </label>
          <noscript>
            <Button type="submit" size="sm">
              Rodyti
            </Button>
          </noscript>
        </AutoSubmitForm>
      </Card>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
        <p aria-live="polite">
          Rasta: <strong className="text-ink tabular-nums">{rows.length}</strong>
          {filters.teacher ? " · filtruojama pagal mokytoją" : ""}
        </p>
        {hasFilters ? (
          <Link href="/admin/requests?status=all" className="font-medium text-accent hover:underline">
            Išvalyti filtrus
          </Link>
        ) : null}
      </div>

      {rows.length === 0 ? (
        <Card>
          <EmptyState icon={<Inbox />} title="Užklausų nerasta" description="Pakeiskite filtrus arba paieškos žodžius." />
        </Card>
      ) : (
        <>
          {/* Planšetė ir kompiuteris: lentelė */}
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Užklausų sąrašas</caption>
                <thead className="border-b border-border bg-surface-2 text-xs font-semibold tracking-wide text-muted uppercase">
                  <tr>
                    <th scope="col" className="px-4 py-3">Užklausa</th>
                    <th scope="col" className="px-4 py-3">Mokytojas</th>
                    <th scope="col" className="px-4 py-3">Pateikta</th>
                    <th scope="col" className="px-4 py-3">Terminas</th>
                    <th scope="col" className="px-4 py-3">Prioritetas</th>
                    <th scope="col" className="px-4 py-3">Būsena</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((r) => {
                    const due = OPEN_STATUSES.includes(r.status) ? describeDue(r.due_date) : null;
                    const unreadCount = unread.get(r.id) ?? 0;
                    return (
                      <tr key={r.id} className="align-middle transition-colors hover:bg-surface-2/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <CategoryIcon category={r.category} className="size-9 rounded-lg" iconClassName="size-4" />
                            <div className="min-w-0">
                              <Link href={`/admin/requests/${r.id}`} className="block max-w-[320px] truncate font-semibold text-ink hover:text-accent">
                                {r.title}
                              </Link>
                              <div className="flex items-center gap-2 text-xs text-subtle">
                                <span className="tabular-nums">{r.request_number}</span>
                                <span aria-hidden>·</span>
                                <span>{CATEGORY_META[r.category].short}</span>
                                {unreadCount > 0 ? (
                                  <Badge tone="accent" size="sm">
                                    {unreadCount} nauj. žin.
                                  </Badge>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Link href={`/admin/teachers/${r.user_id}`} className="text-ink-2 hover:text-accent">
                            {r.profiles?.full_name ?? "—"}
                          </Link>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-muted tabular-nums">{formatDate(r.created_at)}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {r.due_date ? (
                            <div>
                              <span className="tabular-nums text-ink-2">{formatPlainDate(r.due_date)}</span>
                              {due && due.tone !== "muted" ? (
                                <div>
                                  <Badge tone={due.tone} size="sm">
                                    {due.text}
                                  </Badge>
                                </div>
                              ) : null}
                            </div>
                          ) : (
                            <span className="text-subtle">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {r.priority === "normal" ? <span className="text-sm text-muted">Įprastas</span> : <PriorityBadge priority={r.priority} size="sm" />}
                        </td>
                        <td className="px-4 py-3">
                          <QuickStatus requestId={r.id} status={r.status} title={r.title} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Telefonas: kortelės */}
          <ul className="space-y-3 md:hidden">
            {rows.map((r) => {
              const due = OPEN_STATUSES.includes(r.status) ? describeDue(r.due_date) : null;
              const unreadCount = unread.get(r.id) ?? 0;
              return (
                <li key={r.id} className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
                  <div className="flex items-start gap-3">
                    <CategoryIcon category={r.category} className="size-10" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-subtle">
                        <span className="tabular-nums">{r.request_number}</span>
                        <PriorityBadge priority={r.priority} size="sm" />
                        {unreadCount > 0 ? (
                          <Badge tone="accent" size="sm">
                            {unreadCount} nauj. žin.
                          </Badge>
                        ) : null}
                      </div>
                      <Link href={`/admin/requests/${r.id}`} className="mt-1 block font-semibold text-ink hover:text-accent">
                        {r.title}
                      </Link>
                      <p className="mt-1 text-[0.82rem] text-muted">
                        {r.profiles?.full_name ?? "—"} · {formatDate(r.created_at)}
                      </p>
                      {r.due_date ? (
                        <p className="mt-1 flex items-center gap-1.5 text-[0.82rem] text-muted">
                          <CalendarClock className="size-3.5" aria-hidden />
                          {formatPlainDate(r.due_date)}
                          {due && due.tone !== "muted" ? (
                            <Badge tone={due.tone} size="sm">
                              {due.text}
                            </Badge>
                          ) : null}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">
                    <QuickStatus requestId={r.id} status={r.status} title={r.title} />
                    <Link href={`/admin/requests/${r.id}`} className="text-sm font-semibold text-accent">
                      Atidaryti
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
          {rows.length >= 500 ? <p className="mt-4 text-sm text-muted">Rodomos pirmos 500 užklausų. Patikslinkite filtrus.</p> : null}
        </>
      )}
    </>
  );
}
