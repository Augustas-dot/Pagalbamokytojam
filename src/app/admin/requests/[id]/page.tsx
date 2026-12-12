import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { History, Lock, Mail, SlidersHorizontal, UserRound } from "lucide-react";
import { BackLink } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { RequestHeader } from "@/components/requests/request-header";
import { RequestInfo } from "@/components/requests/request-info";
import { FilesPanel } from "@/components/requests/files-panel";
import { DeliverablesPanel } from "@/components/requests/deliverables-panel";
import { MessageThread } from "@/components/requests/message-thread";
import { ActivityTimeline } from "@/components/requests/activity-timeline";
import { DeleteDeliverableButton, DeleteRequestButton, DeliverableUploader, InternalNotes, MetaControl, StatusControl } from "@/components/admin/request-controls";
import { requireAdminPage } from "@/lib/auth";
import { getRequestDetail } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { UUID_RE } from "@/lib/files";

export const metadata: Metadata = { title: "Užklausa" };

export default async function AdminRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const admin = await requireAdminPage();
  const [detail, settings] = await Promise.all([getRequestDetail(id, { id: admin.id, role: "admin" }), getSettings()]);
  if (!detail) notFound();

  const { request, teacher } = detail;
  const maxBytes = settings.max_upload_mb * 1024 * 1024;
  const nextVersion = Math.min(99, detail.deliverables.reduce((m, d) => Math.max(m, d.version_number), 0) + 1);

  return (
    <>
      <BackLink href="/admin/requests" label="Visos užklausos" />
      <RequestHeader request={request} audience="admin" teacherName={teacher?.full_name} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <RequestInfo request={request} />
          <FilesPanel audience="admin" originalFiles={detail.originalFiles} additionalFiles={detail.additionalFiles} links={detail.links} />
          <DeliverablesPanel
            deliverables={detail.deliverables}
            audience="admin"
            adminTools={(d) => (
              <div className="flex justify-end">
                <DeleteDeliverableButton id={d.id} name={d.file_name} />
              </div>
            )}
            actions={request.status !== "cancelled" ? <DeliverableUploader requestId={request.id} nextVersion={nextVersion} maxBytes={maxBytes} /> : null}
          />
          <MessageThread viewerName={admin.full_name} requestId={request.id} userId={admin.id} messages={detail.messages} audience="admin" maxBytes={maxBytes} />
        </div>

        <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
          <Card>
            <CardHeader title="Valdymas" icon={<SlidersHorizontal className="size-5" />} />
            <CardBody className="space-y-5 pt-3">
              <StatusControl key={request.status} requestId={request.id} status={request.status} />
              <div className="border-t border-border pt-5">
                <MetaControl key={`${request.priority}-${request.due_date}`} requestId={request.id} priority={request.priority} dueDate={request.due_date} isEvent={request.category === "event"} />
              </div>
            </CardBody>
          </Card>

          {teacher ? (
            <Card>
              <CardHeader title="Mokytojas" icon={<UserRound className="size-5" />} />
              <CardBody className="pt-3">
                <div className="flex items-center gap-3">
                  <Avatar name={teacher.full_name} />
                  <div className="min-w-0">
                    <Link href={`/admin/teachers/${teacher.id}`} className="block min-h-6 truncate py-0.5 font-semibold text-ink hover:text-accent">
                      {teacher.full_name}
                    </Link>
                    <a href={`mailto:${teacher.email}`} className="flex min-h-6 items-center gap-1 truncate py-0.5 text-sm text-muted hover:text-accent">
                      <Mail className="size-3.5 shrink-0" aria-hidden />
                      {teacher.email}
                    </a>
                  </div>
                </div>
                <Link href={`/admin/requests?status=all&teacher=${teacher.id}`} className="mt-3 inline-block text-sm font-medium text-accent hover:underline">
                  Visos šio mokytojo užklausos
                </Link>
              </CardBody>
            </Card>
          ) : null}

          <Card className="border-[#f4dfb8]">
            <CardHeader title="Vidinės pastabos" description="Matomos tik administratoriams." icon={<Lock className="size-5 text-warning" />} />
            <CardBody className="pt-3">
              <InternalNotes requestId={request.id} notes={detail.notes} />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Istorija" icon={<History className="size-5" />} />
            <CardBody>
              <ActivityTimeline items={detail.activity} audience="admin" />
            </CardBody>
          </Card>

          <DeleteRequestButton requestId={request.id} number={request.request_number} />
        </aside>
      </div>
    </>
  );
}
