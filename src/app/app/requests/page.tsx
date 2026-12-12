import type { Metadata } from "next";
import Link from "next/link";
import { Inbox, Plus } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { RequestCard } from "@/components/requests/request-card";
import { StatusLegend } from "@/components/requests/status-legend";
import { requireTeacherPage } from "@/lib/auth";
import { getTeacherRequests } from "@/lib/queries";
import { IN_PROGRESS_STATUSES, WAITING_TEACHER_STATUSES } from "@/lib/status";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Mano užklausos" };

const FILTERS = [
  { key: "all", label: "Visos" },
  { key: "active", label: "Vykdomos" },
  { key: "waiting", label: "Laukia jūsų" },
  { key: "review", label: "Peržiūrai" },
  { key: "completed", label: "Atliktos" },
  { key: "cancelled", label: "Atšauktos" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

export default async function TeacherRequestsPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const profile = await requireTeacherPage();
  const { filter: raw } = await searchParams;
  const filter: FilterKey = FILTERS.some((f) => f.key === raw) ? (raw as FilterKey) : "all";
  const all = await getTeacherRequests(profile.id);

  const match = (key: FilterKey) => (r: (typeof all)[number]) => {
    switch (key) {
      case "all":
        return true;
      case "active":
        return r.status === "new" || IN_PROGRESS_STATUSES.includes(r.status);
      case "waiting":
        return WAITING_TEACHER_STATUSES.includes(r.status);
      case "review":
        return r.status === "ready_for_review";
      case "completed":
        return r.status === "completed";
      case "cancelled":
        return r.status === "cancelled";
    }
  };
  const list = all.filter(match(filter));

  return (
    <>
      <PageHeader
        title="Mano užklausos"
        description="Visos jūsų pateiktos užklausos ir jų eiga."
        actions={
          <ButtonLink href="/app/requests/new" className="hidden sm:inline-flex">
            <Plus className="size-4" aria-hidden />
            Nauja užklausa
          </ButtonLink>
        }
      />

      <nav aria-label="Užklausų filtrai" className="-mx-4 mb-5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <ul className="flex w-max gap-2">
          {FILTERS.map((f) => {
            const count = all.filter(match(f.key)).length;
            const active = f.key === filter;
            return (
              <li key={f.key}>
                <Link
                  href={f.key === "all" ? "/app/requests" : `/app/requests?filter=${f.key}`}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors",
                    active ? "border-ink bg-ink text-white" : "border-border bg-surface text-ink-2 hover:border-border-strong",
                  )}
                >
                  {f.label}
                  <span className={cn("rounded-full px-1.5 text-xs tabular-nums", active ? "bg-white/20" : "bg-surface-3 text-muted")}>{count}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {list.length ? (
        <div className="space-y-3">
          {list.map((r) => (
            <RequestCard key={r.id} request={r} href={`/app/requests/${r.id}`} />
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={<Inbox />}
            title={filter === "all" ? "Kol kas neturite pateiktų užklausų." : "Šioje grupėje užklausų nėra."}
            description={filter === "all" ? "Prireikus pagalbos, pateikite naują užklausą – visa kita galėsite stebėti čia." : "Pasirinkite kitą filtrą arba pateikite naują užklausą."}
            action={
              <ButtonLink href="/app/requests/new">
                <Plus className="size-4" aria-hidden />
                Pateikti užklausą
              </ButtonLink>
            }
          />
        </Card>
      )}

      <div className="mt-8">
        <StatusLegend />
      </div>
    </>
  );
}
