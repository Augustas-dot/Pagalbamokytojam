import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, Layers, Users } from "lucide-react";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCommittees } from "@/lib/data";
import { attendanceSummary, resolvePeriod, totalsOf } from "@/lib/stats";
import { can } from "@/lib/roles";
import { fullName } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Komitetai" };

export default async function CommitteesPage() {
  const profile = await requireMember();
  const committees = await getCommittees();

  if (!can.viewAllCommittees(profile)) {
    const own = committees.find((c) => c.id === profile.committee_id);
    if (own) redirect(`/committees/${own.slug}`);
    return (
      <>
        <PageHeader title="Komitetai" />
        <Card>
          <EmptyState icon={Layers} title="Jūs dar nepriskirtas komitetui" description="Komitetą priskiria administratorius. Kai būsite priskirtas, čia matysite savo komiteto informaciją." />
        </Card>
      </>
    );
  }

  const supabase = await createClient();
  const period = await resolvePeriod({});
  const [{ data: people }, summary] = await Promise.all([
    supabase.from("profiles").select("id, first_name, last_name, role, committee_id").eq("status", "active"),
    attendanceSummary({ fromUtc: period.fromUtc, toUtc: period.toUtc }),
  ]);

  return (
    <>
      <PageHeader title="Komitetai" description="Trys Mokinių tarybos komitetai, jų koordinatoriai ir nariai." />
      <div className="grid gap-4 lg:grid-cols-3">
        {committees.map((c) => {
          const members = (people ?? []).filter((p) => p.committee_id === c.id);
          const coordinators = members.filter((p) => p.role === "committee_coordinator");
          const rate = totalsOf(summary.filter((s) => s.committee_id === c.id)).rate;
          return (
            <Link key={c.id} href={`/committees/${c.slug}`} className="group flex flex-col rounded-xl border border-border bg-surface p-5 shadow-xs transition-shadow hover:border-border-strong hover:shadow-sm">
              <div className="flex items-center gap-2.5">
                <span className="size-3 rounded-full" style={{ backgroundColor: c.color }} aria-hidden />
                <h2 className="text-[17px] font-semibold text-ink">{c.name}</h2>
              </div>
              <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-muted">{c.description || "Aprašymas nepateiktas."}</p>
              <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-border pt-4 text-sm">
                <div>
                  <dt className="text-xs text-muted">Nariai</dt>
                  <dd className="mt-0.5 text-lg font-semibold text-ink tabular-nums">{members.length}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Dalyvavimas</dt>
                  <dd className="mt-0.5 text-lg font-semibold text-ink tabular-nums">{rate === null ? "—" : `${rate}%`}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-muted">Koordinatorius</dt>
                  <dd className="mt-0.5 truncate font-medium text-ink-2">{coordinators.length ? coordinators.map(fullName).join(", ") : "—"}</dd>
                </div>
              </dl>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-accent">
                <Users className="size-4" aria-hidden />
                Atidaryti komitetą
                <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </span>
            </Link>
          );
        })}
      </div>
    </>
  );
}
