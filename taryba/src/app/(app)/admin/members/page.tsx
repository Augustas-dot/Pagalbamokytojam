import type { Metadata } from "next";
import Link from "next/link";
import { Users } from "lucide-react";
import { committeeMap, getCommittees } from "@/lib/data";
import { searchMembers, type MemberQuery } from "@/lib/members";
import { ROLE_LABEL, STATUS_LABEL } from "@/lib/roles";
import { formatDate, fullName } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Badge, CommitteeBadge, type Tone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { MemberFilters } from "@/components/members/member-filters";
import type { AccountStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Visi nariai" };

const STATUS_TONE: Record<AccountStatus, Tone> = { active: "success", pending: "warning", inactive: "neutral", rejected: "danger" };

export default async function AdminMembersPage({ searchParams }: { searchParams: Promise<MemberQuery> }) {
  const sp = await searchParams;
  const [committees, list] = await Promise.all([committeeMap(), getCommittees()]);
  const { members, count } = await searchMembers(sp, { allowedStatuses: ["active", "inactive", "pending", "rejected"], limit: 1000 });

  return (
    <>
      <MemberFilters action="/admin/members" values={sp} committees={list} statuses={["active", "pending", "inactive", "rejected"]} />
      <Card>
        <div className="border-b border-border px-5 py-3 text-sm text-muted">Rasta: {count}</div>
        {members.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-border bg-surface-2 text-left text-xs text-muted">
                  <th className="px-5 py-2.5 font-medium">Narys</th>
                  <th className="px-3 py-2.5 font-medium">Klasė</th>
                  <th className="px-3 py-2.5 font-medium">Vaidmuo</th>
                  <th className="px-3 py-2.5 font-medium">Komitetas</th>
                  <th className="px-3 py-2.5 font-medium">Būsena</th>
                  <th className="px-5 py-2.5 font-medium">Registracija</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {members.map((m) => {
                  const c = m.committee_id ? committees.get(m.committee_id) : undefined;
                  return (
                    <tr key={m.id} className="hover:bg-surface-2">
                      <td className="px-5 py-2.5">
                        <Link href={`/admin/members/${m.id}`} className="flex items-center gap-3">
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
                      <td className="px-3 py-2.5"><Badge tone={STATUS_TONE[m.status]}>{STATUS_LABEL[m.status]}</Badge></td>
                      <td className="px-5 py-2.5 text-muted">{formatDate(m.created_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={Users} title="Narių nerasta" />
        )}
      </Card>
    </>
  );
}
