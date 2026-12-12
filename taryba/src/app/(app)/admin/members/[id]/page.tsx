import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Activity, ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { committeeMap, getCommittees, profileNames } from "@/lib/data";
import { ROLE_LABEL, STATUS_LABEL } from "@/lib/roles";
import { formatDateTime, fullName } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Alert } from "@/components/ui/alert";
import { Badge, CommitteeBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { MemberAdminForm } from "@/components/admin/member-admin-form";
import { ActivityList } from "@/components/admin/activity-list";

export const metadata: Metadata = { title: "Nario valdymas" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AdminMemberPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const me = await requireAdmin();
  const supabase = await createClient();
  const { data: m } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
  if (!m) notFound();
  const [committees, list, { data: logs }] = await Promise.all([
    committeeMap(),
    getCommittees(),
    supabase.from("activity_logs").select("*").eq("entity_type", "profile").eq("entity_id", m.id).order("created_at", { ascending: false }).limit(20),
  ]);
  const names = await profileNames([...(logs ?? []).map((l) => l.actor_id), m.approved_by]);
  const c = m.committee_id ? committees.get(m.committee_id) : undefined;

  return (
    <>
      <PageHeader
        title={fullName(m)}
        back={{ href: "/admin/members", label: "Visi nariai" }}
        actions={
          m.status === "active" || m.status === "inactive" ? (
            <ButtonLink href={`/members/${m.id}`} variant="secondary" size="sm">
              <ExternalLink className="size-4" aria-hidden />
              Nario puslapis
            </ButtonLink>
          ) : null
        }
      />
      <div className="grid gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
        <Card className="self-start">
          <CardBody className="flex items-center gap-3 p-5">
            <Avatar person={m} size="lg" />
            <div className="min-w-0">
              <p className="font-semibold text-ink">{fullName(m)}</p>
              <p className="truncate text-sm text-muted">{m.email}</p>
              <p className="text-sm text-muted">{m.class_name || "Klasė nenurodyta"}</p>
            </div>
          </CardBody>
          <dl className="space-y-2.5 border-t border-border px-5 py-4 text-sm">
            <div className="flex items-center justify-between gap-2"><dt className="text-muted">Vaidmuo</dt><dd><Badge tone="accent">{ROLE_LABEL[m.role]}</Badge></dd></div>
            <div className="flex items-center justify-between gap-2"><dt className="text-muted">Komitetas</dt><dd>{c ? <CommitteeBadge name={c.name} color={c.color} /> : "—"}</dd></div>
            <div className="flex items-center justify-between gap-2"><dt className="text-muted">Būsena</dt><dd><Badge>{STATUS_LABEL[m.status]}</Badge></dd></div>
            <div className="flex items-center justify-between gap-2"><dt className="text-muted">Registracija</dt><dd className="text-ink-2">{formatDateTime(m.created_at)}</dd></div>
            {m.approved_at ? (
              <div className="flex items-center justify-between gap-2"><dt className="text-muted">Patvirtino</dt><dd className="text-right text-ink-2">{fullName(names.get(m.approved_by ?? ""))}, {formatDateTime(m.approved_at)}</dd></div>
            ) : null}
          </dl>
        </Card>
        <div className="space-y-5">
          <Card>
            <CardHeader title="Teisės ir būsena" description="Vaidmuo nustato, ką narys gali matyti ir keisti sistemoje." />
            <CardBody className="p-5">
              {m.id === me.id ? <Alert tone="info" className="mb-4">Tai jūsų paskyra: savo administratoriaus teisių pašalinti negalite.</Alert> : null}
              <MemberAdminForm id={m.id} role={m.role} committee={m.committee_id} status={m.status} committees={list} mode={m.status === "pending" ? "approve" : "edit"} />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Pakeitimų istorija" icon={<Activity className="size-4" aria-hidden />} />
            {logs?.length ? <ActivityList logs={logs} names={names} /> : <EmptyState icon={Activity} title="Įrašų nėra" className="py-8" />}
          </Card>
        </div>
      </div>
    </>
  );
}
