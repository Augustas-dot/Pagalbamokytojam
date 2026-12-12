import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Inbox, Mail } from "lucide-react";
import { BackLink } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { RequestCard } from "@/components/requests/request-card";
import { AccountStatusActions, DeleteTeacherButton } from "@/components/admin/teacher-controls";
import { requireAdminPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getTeacherRequests } from "@/lib/queries";
import { ACCOUNT_STATUS_META, OPEN_STATUSES } from "@/lib/status";
import { formatDate } from "@/lib/format";
import { UUID_RE } from "@/lib/files";

export const metadata: Metadata = { title: "Mokytojas" };

export default async function TeacherDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const admin = await requireAdminPage();
  const supabase = await createClient();
  const { data: teacher } = await supabase.from("profiles").select("id, full_name, email, role, account_status, created_at, email_notifications").eq("id", id).maybeSingle();
  if (!teacher || teacher.role !== "teacher") notFound();

  const requests = await getTeacherRequests(id, { adminViewerId: admin.id });
  const meta = ACCOUNT_STATUS_META[teacher.account_status];
  const open = requests.filter((r) => OPEN_STATUSES.includes(r.status)).length;
  const done = requests.filter((r) => r.status === "completed").length;

  return (
    <>
      <BackLink href="/admin/teachers" label="Mokytojai" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="space-y-6">
          <Card>
            <CardBody className="flex flex-col items-center text-center">
              <Avatar name={teacher.full_name} size="lg" />
              <h1 className="mt-3 font-display text-xl font-bold tracking-[-0.02em] text-ink">{teacher.full_name}</h1>
              <a href={`mailto:${teacher.email}`} className="mt-1 flex items-center gap-1.5 text-sm text-muted hover:text-accent">
                <Mail className="size-3.5" aria-hidden />
                {teacher.email}
              </a>
              <Badge tone={meta.tone} className="mt-3">
                {meta.label}
              </Badge>
              <dl className="mt-5 grid w-full grid-cols-3 gap-2 border-t border-border pt-4 text-center">
                <div>
                  <dt className="text-xs text-subtle">Užklausos</dt>
                  <dd className="font-display text-lg font-bold tabular-nums">{requests.length}</dd>
                </div>
                <div>
                  <dt className="text-xs text-subtle">Aktyvios</dt>
                  <dd className="font-display text-lg font-bold tabular-nums">{open}</dd>
                </div>
                <div>
                  <dt className="text-xs text-subtle">Atliktos</dt>
                  <dd className="font-display text-lg font-bold tabular-nums">{done}</dd>
                </div>
              </dl>
              <p className="mt-4 text-xs text-muted">
                Užsiregistravo {formatDate(teacher.created_at)} · El. laiškai {teacher.email_notifications ? "įjungti" : "išjungti"}
              </p>
              <div className="mt-5 w-full [&>button]:w-full">
                <AccountStatusActions userId={teacher.id} status={teacher.account_status} name={teacher.full_name} />
              </div>
              {teacher.role === "teacher" ? (
                <div className="mt-2 w-full [&>button]:w-full">
                  <DeleteTeacherButton userId={teacher.id} name={teacher.full_name} email={teacher.email} />
                </div>
              ) : null}
            </CardBody>
          </Card>
        </aside>

        <Card>
          <CardHeader title="Užklausos" description="Visos šio mokytojo pateiktos užklausos." />
          <CardBody className="pt-3">
            {requests.length === 0 ? (
              <EmptyState icon={<Inbox />} title="Užklausų dar nėra" />
            ) : (
              <ul className="space-y-3">
                {requests.map((r) => (
                  <li key={r.id}>
                    <RequestCard request={r} href={`/admin/requests/${r.id}`} />
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
