import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import { getCommittees } from "@/lib/data";
import { audienceOptions } from "@/lib/events";
import { priorityOptions } from "@/lib/announcements";
import { updateAnnouncement } from "@/server/announcements";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { AnnouncementForm } from "@/components/announcements/announcement-form";

export const metadata: Metadata = { title: "Redaguoti pranešimą" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditAnnouncementPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const profile = await requirePermission(can.postAnnouncements);
  const supabase = await createClient();
  const { data: a } = await supabase.from("announcements").select("*").eq("id", id).maybeSingle();
  if (!a) notFound();
  if (!can.manageAnnouncement(profile, a)) redirect("/announcements");
  return (
    <>
      <PageHeader title="Redaguoti pranešimą" back={{ href: "/announcements", label: "Pranešimai" }} />
      <Card className="max-w-3xl">
        <CardBody className="p-5 sm:p-6">
          <AnnouncementForm
            action={updateAnnouncement}
            audiences={audienceOptions(profile, await getCommittees())}
            priorities={priorityOptions(profile)}
            defaults={{ id: a.id, title: a.title, body: a.body, priority: a.priority, committee: a.committee_id ? String(a.committee_id) : "" }}
            submitLabel="Išsaugoti"
          />
        </CardBody>
      </Card>
    </>
  );
}
