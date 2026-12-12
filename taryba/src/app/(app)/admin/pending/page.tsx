import type { Metadata } from "next";
import { Inbox, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCommittees } from "@/lib/data";
import { formatDateTime, fullName } from "@/lib/format";
import { Card, CardHeader } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { MemberAdminForm } from "@/components/admin/member-admin-form";

export const metadata: Metadata = { title: "Laukiantys patvirtinimo" };

export default async function PendingPage() {
  const supabase = await createClient();
  const [committees, { data: pending }, { data: rejected }] = await Promise.all([
    getCommittees(),
    supabase.from("profiles").select("*").eq("status", "pending").order("created_at"),
    supabase.from("profiles").select("*").eq("status", "rejected").order("updated_at", { ascending: false }).limit(20),
  ]);

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader title="Laukiantys patvirtinimo" description="Patvirtinkite narį, priskirkite komitetą ir vaidmenį arba atmeskite registraciją." />
        {pending?.length ? (
          <ul className="divide-y divide-border">
            {pending.map((p) => (
              <li key={p.id} className="grid gap-4 px-5 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:items-start">
                <div className="flex items-start gap-3">
                  <Avatar person={p} />
                  <div className="min-w-0">
                    <p className="font-medium text-ink">
                      {fullName(p)} <span className="font-normal text-muted">{p.class_name}</span>
                    </p>
                    <p className="flex items-center gap-1 truncate text-sm text-muted">
                      <Mail className="size-3.5" aria-hidden />
                      {p.email}
                    </p>
                    <p className="mt-1 text-xs text-subtle">Užsiregistravo {formatDateTime(p.created_at)}</p>
                  </div>
                </div>
                <MemberAdminForm id={p.id} role={p.role} committee={p.committee_id} status={p.status} committees={committees} mode="approve" />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={Inbox} title="Naujų registracijų nėra" description="Kai kas nors užsiregistruos, jie atsiras čia, o šoniniame meniu matysite pranešimą." />
        )}
      </Card>

      {rejected?.length ? (
        <Card>
          <CardHeader title="Atmestos registracijos" description="Jei atmetėte per klaidą, galite narį patvirtinti." />
          <ul className="divide-y divide-border">
            {rejected.map((p) => (
              <li key={p.id} className="grid gap-4 px-5 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:items-start">
                <div className="flex items-start gap-3">
                  <Avatar person={p} />
                  <div className="min-w-0">
                    <p className="font-medium text-ink">{fullName(p)}</p>
                    <p className="truncate text-sm text-muted">{p.email}</p>
                  </div>
                </div>
                <MemberAdminForm id={p.id} role={p.role} committee={p.committee_id} status={p.status} committees={committees} mode="restore" />
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
