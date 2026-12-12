"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireActor } from "@/lib/auth";
import { can } from "@/lib/roles";
import { dbError, invalid, str, toFormError } from "@/lib/actions";
import { eventSchema, parseCommittee } from "@/lib/schemas/forms";
import { vilniusToUtc } from "@/lib/format";
import type { FormState } from "@/lib/types";

function readEvent(fd: FormData) {
  return eventSchema.safeParse({
    title: str(fd, "title"),
    description: str(fd, "description"),
    location: str(fd, "location"),
    event_type: str(fd, "event_type"),
    date: str(fd, "date"),
    start_time: str(fd, "start_time"),
    end_time: str(fd, "end_time"),
    committee: str(fd, "committee"),
    track_attendance: fd.get("track_attendance") === "on",
  });
}

export async function createEvent(_: FormState, fd: FormData): Promise<FormState> {
  let id: string;
  try {
    const { supabase, profile } = await requireActor(can.createEvents);
    const parsed = readEvent(fd);
    if (!parsed.success) return invalid(parsed.error);
    const v = parsed.data;
    const committeeId = parseCommittee(v.committee);
    if (!can.manageEvent(profile, committeeId)) return { ok: false, error: "Galite kurti tik savo komiteto susirinkimus." };
    const { data, error } = await supabase
      .from("events")
      .insert({
        title: v.title,
        description: v.description,
        location: v.location,
        event_type: v.event_type,
        starts_at: vilniusToUtc(v.date, v.start_time).toISOString(),
        ends_at: vilniusToUtc(v.date, v.end_time).toISOString(),
        committee_id: committeeId,
        track_attendance: v.track_attendance,
      })
      .select("id")
      .single();
    if (error || !data) return dbError(error);
    id = data.id;
  } catch (e) {
    return toFormError(e);
  }
  revalidatePath("/", "layout");
  redirect(`/meetings/${id}?created=1`);
}

export async function updateEvent(_: FormState, fd: FormData): Promise<FormState> {
  const id = str(fd, "id");
  try {
    const { supabase, profile } = await requireActor(can.createEvents);
    const parsed = readEvent(fd);
    if (!parsed.success) return invalid(parsed.error);
    const v = parsed.data;
    const committeeId = parseCommittee(v.committee);
    if (!can.manageEvent(profile, committeeId)) return { ok: false, error: "Galite valdyti tik savo komiteto susirinkimus." };
    const { data, error } = await supabase
      .from("events")
      .update({
        title: v.title,
        description: v.description,
        location: v.location,
        event_type: v.event_type,
        starts_at: vilniusToUtc(v.date, v.start_time).toISOString(),
        ends_at: vilniusToUtc(v.date, v.end_time).toISOString(),
        committee_id: committeeId,
        track_attendance: v.track_attendance,
      })
      .eq("id", id)
      .select("id");
    if (error) return dbError(error);
    if (!data?.length) return { ok: false, error: "Susirinkimas nerastas arba neturite teisių jo keisti." };
  } catch (e) {
    return toFormError(e);
  }
  revalidatePath("/", "layout");
  redirect(`/meetings/${id}?updated=1`);
}

export async function deleteEvent(id: string): Promise<FormState> {
  try {
    const { supabase } = await requireActor(can.createEvents);
    const { data, error } = await supabase.from("events").delete().eq("id", id).select("id");
    if (error) return dbError(error);
    if (!data?.length) return { ok: false, error: "Susirinkimas nerastas arba neturite teisių jo šalinti." };
  } catch (e) {
    return toFormError(e);
  }
  revalidatePath("/", "layout");
  redirect("/meetings?deleted=1");
}
