import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Clock, Search, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { AutoSubmitForm } from "@/components/admin/auto-submit-form";
import { InviteTeacherButton, RevokeInvitationButton } from "@/components/admin/teacher-controls";
import { requireAdminPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isEmailConfigured } from "@/lib/email";
import { ACCOUNT_STATUS_META, OPEN_STATUSES } from "@/lib/status";
import { formatDate, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Mokytojai" };

const STATUS_FILTERS = [
  { key: "", label: "Visi" },
  { key: "active", label: "Aktyvūs" },
  { key: "pending", label: "Laukia patvirtinimo" },
  { key: "suspended", label: "Sustabdyti" },
] as const;

export default async function TeachersPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  await requireAdminPage();
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 100);
  const statusFilter = STATUS_FILTERS.some((f) => f.key === sp.status) ? (sp.status ?? "") : "";
  const supabase = await createClient();

  const [{ data: teachers }, { data: requests }, { data: invitations }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, account_status, created_at").eq("role", "teacher").order("full_name"),
    supabase.from("requests").select("user_id, status, created_at"),
    supabase.from("invitations").select("id, email, full_name, expires_at, created_at").is("accepted_at", null).is("revoked_at", null).gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }),
  ]);

  const all = teachers ?? [];
  const stats = new Map<string, { total: number; open: number; last: string | null }>();
  for (const r of requests ?? []) {
    const s = stats.get(r.user_id) ?? { total: 0, open: 0, last: null };
    s.total++;
    if (OPEN_STATUSES.includes(r.status)) s.open++;
    if (!s.last || r.created_at > s.last) s.last = r.created_at;
    stats.set(r.user_id, s);
  }

  const term = q.trim().toLocaleLowerCase("lt");
  const list = all.filter(
    (t) => (!statusFilter || t.account_status === statusFilter) && (!term || t.full_name.toLocaleLowerCase("lt").includes(term) || t.email.toLowerCase().includes(term)),
  );
  const countBy = (k: string) => (k ? all.filter((t) => t.account_status === k).length : all.length);

  return (
    <>
      <PageHeader title="Mokytojai" description="Platformos naudotojai, jų prieiga ir pakvietimai." actions={<InviteTeacherButton emailEnabled={isEmailConfigured()} />} />

      {(invitations ?? []).length > 0 ? (
        <Card className="mb-6">
          <CardHeader title="Laukiantys pakvietimai" description="Dar nepriimti ir galiojantys pakvietimai." icon={<Clock className="size-5" />} />
          <CardBody className="pt-2">
            <ul className="divide-y divide-border">
              {(invitations ?? []).map((inv) => (
                <li key={inv.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-medium text-ink">{inv.full_name}</p>
                    <p className="text-sm text-muted">
                      {inv.email} · galioja iki {formatDateTime(inv.expires_at)}
                    </p>
                  </div>
                  <RevokeInvitationButton id={inv.id} email={inv.email} />
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      ) : null}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav aria-label="Paskyrų būsenos filtras" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <ul className="flex w-max gap-2">
            {STATUS_FILTERS.map((f) => {
              const active = f.key === statusFilter;
              const params = new URLSearchParams();
              if (f.key) params.set("status", f.key);
              if (q) params.set("q", q);
              return (
                <li key={f.key || "all"}>
                  <Link
                    href={`/admin/teachers${params.size ? `?${params}` : ""}`}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors",
                      active ? "border-ink bg-ink text-white" : "border-border bg-surface text-ink-2 hover:border-border-strong",
                    )}
                  >
                    {f.label}
                    <span className={cn("text-xs tabular-nums", active ? "text-white/70" : "text-subtle")}>{countBy(f.key)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <AutoSubmitForm action="/admin/teachers" className="sm:w-72">
          {statusFilter ? <input type="hidden" name="status" value={statusFilter} /> : null}
          <label className="relative block">
            <span className="sr-only">Ieškoti mokytojo</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" aria-hidden />
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Vardas arba el. paštas"
              className="h-10 w-full rounded-xl border border-border bg-surface pr-3 pl-9 text-sm shadow-xs hover:border-border-strong focus:border-accent focus:ring-4 focus:ring-[var(--accent-ring)] focus:outline-none"
            />
          </label>
        </AutoSubmitForm>
      </div>

      {list.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Users />}
            title={all.length === 0 ? "Mokytojų dar nėra" : "Nieko nerasta"}
            description={all.length === 0 ? "Pakvieskite pirmąjį mokytoją – jis gaus nuorodą paskyrai susikurti." : "Pakeiskite paieškos žodžius ar filtrą."}
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-border">
            {list.map((t) => {
              const s = stats.get(t.id);
              const meta = ACCOUNT_STATUS_META[t.account_status];
              return (
                <li key={t.id}>
                  <Link href={`/admin/teachers/${t.id}`} className="flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-surface-2 sm:px-5">
                    <Avatar name={t.full_name} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-semibold text-ink">{t.full_name}</span>
                        {t.account_status !== "active" ? (
                          <Badge tone={meta.tone} size="sm">
                            {meta.label}
                          </Badge>
                        ) : null}
                      </div>
                      <p className="truncate text-sm text-muted">{t.email}</p>
                    </div>
                    <dl className="hidden gap-6 text-right text-sm sm:flex">
                      <div>
                        <dt className="text-xs text-subtle">Užklausos</dt>
                        <dd className="font-semibold text-ink tabular-nums">{s?.total ?? 0}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-subtle">Aktyvios</dt>
                        <dd className="font-semibold text-ink tabular-nums">{s?.open ?? 0}</dd>
                      </div>
                      <div className="w-28">
                        <dt className="text-xs text-subtle">Paskutinė</dt>
                        <dd className="text-ink-2 tabular-nums">{s?.last ? formatDate(s.last) : "—"}</dd>
                      </div>
                    </dl>
                    <ChevronRight className="size-4 shrink-0 text-subtle" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </>
  );
}
