import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/roles";
import { getCommittees } from "@/lib/data";
import { audienceOptions } from "@/lib/events";
import { priorityOptions } from "@/lib/announcements";
import { createAnnouncement } from "@/server/announcements";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { AnnouncementForm } from "@/components/announcements/announcement-form";

export const metadata: Metadata = { title: "Naujas pranešimas" };

export default async function NewAnnouncementPage() {
  const profile = await requirePermission(can.postAnnouncements);
  return (
    <>
      <PageHeader title="Naujas pranešimas" back={{ href: "/announcements", label: "Pranešimai" }} />
      <Card className="max-w-3xl">
        <CardBody className="p-5 sm:p-6">
          <AnnouncementForm action={createAnnouncement} audiences={audienceOptions(profile, await getCommittees())} priorities={priorityOptions(profile)} defaults={{}} submitLabel="Paskelbti" />
        </CardBody>
      </Card>
    </>
  );
}
