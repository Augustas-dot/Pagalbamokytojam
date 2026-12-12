import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import { getCommittees } from "@/lib/data";
import { audienceOptions } from "@/lib/events";
import { toDateInput, toTimeInput } from "@/lib/format";
import { updateEvent } from "@/server/events";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { EventForm } from "@/components/meetings/event-form";

export const metadata: Metadata = { title: "Redaguoti susirinkimą" };

export default async function EditMeetingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profile = await requirePermission(can.createEvents);
  const supabase = await createClient();
  const { data: event } = await supabase.from("events").select("*").eq("id", id).maybeSingle();
  if (!event) notFound();
  if (!can.manageEvent(profile, event.committee_id)) redirect(`/meetings/${id}`);
  return (
    <>
      <PageHeader title="Redaguoti susirinkimą" description={event.title} back={{ href: `/meetings/${id}`, label: "Atgal į susirinkimą" }} />
      <Card className="max-w-3xl">
        <CardBody className="p-5 sm:p-6">
          <EventForm
            action={updateEvent}
            audiences={audienceOptions(profile, await getCommittees())}
            defaults={{
              id: event.id,
              title: event.title,
              description: event.description,
              location: event.location,
              event_type: event.event_type,
              date: toDateInput(event.starts_at),
              start_time: toTimeInput(event.starts_at),
              end_time: toTimeInput(event.ends_at),
              committee: event.committee_id ? String(event.committee_id) : "",
              track_attendance: event.track_attendance,
            }}
            submitLabel="Išsaugoti pakeitimus"
            cancelHref={`/meetings/${id}`}
          />
        </CardBody>
      </Card>
    </>
  );
}
