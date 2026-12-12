import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/roles";
import { getCommittees } from "@/lib/data";
import { audienceOptions } from "@/lib/events";
import { isValidDate, todayVilnius } from "@/lib/format";
import { createEvent } from "@/server/events";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { EventForm } from "@/components/meetings/event-form";

export const metadata: Metadata = { title: "Naujas susirinkimas" };

export default async function NewMeetingPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const { date } = await searchParams;
  const profile = await requirePermission(can.createEvents);
  const audiences = audienceOptions(profile, await getCommittees());
  return (
    <>
      <PageHeader title="Naujas susirinkimas" description="Sukurkite susirinkimą ar veiklą visai tarybai arba komitetui." back={{ href: "/meetings", label: "Susirinkimai" }} />
      <Card className="max-w-3xl">
        <CardBody className="p-5 sm:p-6">
          <EventForm
            action={createEvent}
            audiences={audiences}
            defaults={{ date: isValidDate(date) ? date : todayVilnius(), event_type: profile.role === "committee_coordinator" ? "committee_meeting" : "general_meeting" }}
            submitLabel="Sukurti susirinkimą"
            cancelHref="/meetings"
          />
        </CardBody>
      </Card>
    </>
  );
}
