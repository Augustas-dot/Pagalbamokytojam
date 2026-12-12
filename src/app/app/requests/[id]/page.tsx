import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowDown, History, Info } from "lucide-react";
import { BackLink } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { RequestHeader } from "@/components/requests/request-header";
import { RequestInfo } from "@/components/requests/request-info";
import { FilesPanel } from "@/components/requests/files-panel";
import { AddMaterials } from "@/components/requests/add-materials";
import { DeliverablesPanel, groupDeliverables } from "@/components/requests/deliverables-panel";
import { TeacherResultActions } from "@/components/requests/teacher-result-actions";
import { MessageThread } from "@/components/requests/message-thread";
import { ActivityTimeline } from "@/components/requests/activity-timeline";
import { CancelRequestButton } from "@/components/requests/teacher-request-actions";
import { requireTeacherPage } from "@/lib/auth";
import { getRequestDetail } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { STATUS_META } from "@/lib/status";
import { UUID_RE } from "@/lib/files";

export const metadata: Metadata = { title: "Užklausa" };

const CANCELLABLE = new Set(["new", "reviewing", "needs_info", "approved", "awaiting_teacher"]);

export default async function TeacherRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const profile = await requireTeacherPage();
  const [detail, settings] = await Promise.all([getRequestDetail(id, { id: profile.id, role: "teacher" }), getSettings()]);
  if (!detail) notFound();

  const { request } = detail;
  const maxBytes = settings.max_upload_mb * 1024 * 1024;
  const groups = groupDeliverables(detail.deliverables);
  const hasResults = groups.length > 0;
  const status = STATUS_META[request.status];
  const waitingForTeacher = request.status === "needs_info" || request.status === "awaiting_teacher";

  return (
    <>
      <BackLink href="/app/requests" label="Mano užklausos" />
      <RequestHeader request={request} audience="teacher" />

      <Alert
        tone={waitingForTeacher ? "warning" : request.status === "ready_for_review" ? "success" : request.status === "cancelled" ? "info" : "info"}
        className="mb-6"
        title={status.label}
        action={
          waitingForTeacher ? (
            <a href="#messages" className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold hover:bg-white/50">
              Atsakyti <ArrowDown className="size-4" aria-hidden />
            </a>
          ) : request.status === "ready_for_review" ? (
            <a href="#results" className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold hover:bg-white/50">
              Peržiūrėti <ArrowDown className="size-4" aria-hidden />
            </a>
          ) : null
        }
      >
        {status.description}
      </Alert>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          {hasResults || request.status === "ready_for_review" ? (
            <DeliverablesPanel
              deliverables={detail.deliverables}
              audience="teacher"
              actions={
                hasResults && request.status !== "cancelled" ? (
                  <TeacherResultActions
                    requestId={request.id}
                    canAccept={["ready_for_review", "in_progress", "approved"].includes(request.status)}
                    versions={groups.flatMap((g) => g.files.map((f) => ({ id: f.id, label: `${g.label} – ${f.file_name}` })))}
                  />
                ) : null
              }
            />
          ) : null}

          <RequestInfo request={request} />

          <FilesPanel
            audience="teacher"
            originalFiles={detail.originalFiles}
            additionalFiles={detail.additionalFiles}
            links={detail.links}
            action={request.status !== "cancelled" ? <AddMaterials requestId={request.id} userId={profile.id} maxBytes={maxBytes} /> : null}
          />

          <MessageThread viewerName={profile.full_name} requestId={request.id} userId={profile.id} messages={detail.messages} audience="teacher" maxBytes={maxBytes} disabled={request.status === "cancelled"} />
        </div>

        <aside className="space-y-6">
          {CANCELLABLE.has(request.status) ? (
            <Card>
              <CardHeader title="Veiksmai" icon={<Info className="size-5" />} />
              <CardBody className="pt-3">
                <CancelRequestButton requestId={request.id} />
              </CardBody>
            </Card>
          ) : null}
          <Card>
            <CardHeader title="Istorija" icon={<History className="size-5" />} />
            <CardBody>
              <ActivityTimeline items={detail.activity} audience="teacher" />
            </CardBody>
          </Card>
        </aside>
      </div>
    </>
  );
}
