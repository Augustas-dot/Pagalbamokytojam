import type { Metadata } from "next";
import Link from "next/link";
import { Users } from "lucide-react";
import { requirePermission } from "@/lib/auth";
import { getCommittees, committeeMap } from "@/lib/data";
import { searchMembers, type MemberQuery } from "@/lib/members";
import { attendanceSummary, resolvePeriod } from "@/lib/stats";
import { ROLE_LABEL, STATUS_LABEL, can, isAdmin, isLeader } from "@/lib/roles";
import { fullName } from "@/lib/format";
import { cn } from "@/lib/cn";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Badge, CommitteeBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { MemberFilters } from "@/components/members/member-filters";

export const metadata: Metadata = { title: "Nariai" };

export default async function MembersPage({ searchParams }: { searchParams: Promise<MemberQuery> }) {
  const sp = await searchParams;
  const profile = await requirePermission(can.viewMembers);
  const leader = isLeader(profile);
  const [committees, list, period] = await Promise.all([committeeMap(), getCommittees(), resolvePeriod({})]);
  const { members, count } = await searchMembers(sp, { allowedStatuses: leader ? ["active", "inactive"] : ["active"] });
  const summary = await attendanceSummary({ fromUtc: period.fromUtc, toUtc: period.toUtc, committee: leader ? null : profile.committee_id });
  const rate = new Map(summary.map((s) => [s.profile_id, s.rate]));

  return (
    <>
      <PageHeader
        title="Nariai"
        description={leader ? "Visi Mokinių tarybos nariai." : "Jūsų komiteto nariai ir tarybos vadovybė."}
      />
      <MemberFilters action="/members" values={sp} committees={leader ? list : undefined} statuses={leader ? ["active", "inactive"] : undefined} />
      <Card>
        <div className="border-b border-border px-5 py-3 text-sm text-muted">Rasta: {count}</div>
        {members.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-border bg-surface-2 text-left text-xs text-muted">
                  <th className="px-5 py-2.5 font-medium">Narys</th>
                  <th className="px-3 py-2.5 font-medium">Klasė</th>
                  <th className="px-3 py-2.5 font-medium">Vaidmuo</th>
                  <th className="px-3 py-2.5 font-medium">Komitetas</th>
                  <th className="px-3 py-2.5 text-right font-medium">Dalyvavimas</th>
                  <th className="px-5 py-2.5 font-medium">Būsena</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {members.map((m) => {
                  const c = m.committee_id ? committees.get(m.committee_id) : undefined;
                  const r = rate.get(m.id);
                  return (
                    <tr key={m.id} className="hover:bg-surface-2">
                      <td className="px-5 py-2.5">
                        <Link href={isAdmin(profile) ? `/admin/members/${m.id}` : `/members/${m.id}`} className="flex items-center gap-3">
                          <Avatar person={m} size="sm" />
                          <span className="min-w-0">
                            <span className="block font-medium text-ink hover:text-accent">{fullName(m)}</span>
                            <span className="block truncate text-xs text-muted">{m.email}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 text-ink-2">{m.class_name || "—"}</td>
                      <td className="px-3 py-2.5 text-ink-2">{ROLE_LABEL[m.role]}</td>
                      <td className="px-3 py-2.5">{c ? <CommitteeBadge name={c.name} color={c.color} /> : <span className="text-muted">—</span>}</td>
                      <td className={cn("px-3 py-2.5 text-right font-medium tabular-nums", r === undefined || r === null ? "text-muted" : r >= period.goal ? "text-success" : "text-danger")}>{r === undefined || r === null ? "—" : `${r}%`}</td>
                      <td className="px-5 py-2.5">
                        <Badge tone={m.status === "active" ? "success" : "neutral"}>{STATUS_LABEL[m.status]}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={Users} title="Narių nerasta" description="Pakeiskite paieškos kriterijus." />
        )}
      </Card>
    </>
  );
}
