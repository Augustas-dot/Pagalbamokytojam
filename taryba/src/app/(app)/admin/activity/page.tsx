import type { Metadata } from "next";
import Link from "next/link";
import { Activity } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { profileNames } from "@/lib/data";
import { ENTITY_LABEL } from "@/lib/activity";
import { withParams } from "@/lib/url";
import { cn } from "@/lib/cn";
import { Card, CardHeader } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ActivityList } from "@/components/admin/activity-list";

export const metadata: Metadata = { title: "Veiksmų istorija" };

const PAGE_SIZE = 40;

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ type?: string; page?: string }> }) {
  const sp = await searchParams;
  const type = sp.type && sp.type in ENTITY_LABEL ? sp.type : undefined;
  const page = Math.max(1, Math.min(1000, Number(sp.page) || 1));
  const supabase = await createClient();
  let q = supabase.from("activity_logs").select("*", { count: "exact" });
  if (type) q = q.eq("entity_type", type);
  const { data, count } = await q.order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const logs = data ?? [];
  const names = await profileNames(logs.map((l) => l.actor_id));
  const total = count ?? 0;

  return (
    <Card>
      <CardHeader title="Veiksmų istorija" description="Visi svarbūs veiksmai sistemoje: kas, ką ir kada pakeitė. Įrašų keisti ar trinti negalima." icon={<Activity className="size-4" aria-hidden />} />
      <nav aria-label="Filtras" className="flex gap-1 overflow-x-auto border-b border-border px-5 py-3">
        {[{ value: undefined, label: "Visi" }, ...Object.entries(ENTITY_LABEL).map(([value, label]) => ({ value, label }))].map((f) => (
          <Link
            key={f.label}
            href={withParams("/admin/activity", {}, { type: f.value })}
            aria-current={type === f.value ? "page" : undefined}
            className={cn("inline-flex h-8 shrink-0 items-center rounded-full border px-3 text-[13px] font-medium", type === f.value ? "border-ink bg-ink text-white" : "border-border bg-surface text-ink-2 hover:border-border-strong")}
          >
            {f.label}
          </Link>
        ))}
      </nav>
      {logs.length ? <ActivityList logs={logs} names={names} /> : <EmptyState icon={Activity} title="Įrašų nėra" />}
      {total > PAGE_SIZE ? (
        <div className="flex items-center justify-between border-t border-border px-5 py-3 text-sm text-muted">
          <span>Puslapis {page} iš {Math.ceil(total / PAGE_SIZE)}</span>
          <div className="flex gap-2">
            {page > 1 ? <ButtonLink size="sm" variant="secondary" href={withParams("/admin/activity", { type }, { page: page > 2 ? String(page - 1) : undefined })}>Naujesni</ButtonLink> : null}
            {page * PAGE_SIZE < total ? <ButtonLink size="sm" variant="secondary" href={withParams("/admin/activity", { type }, { page: String(page + 1) })}>Senesni</ButtonLink> : null}
          </div>
        </div>
      ) : null}
    </Card>
  );
}
