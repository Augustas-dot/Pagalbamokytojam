"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireActor } from "@/lib/auth";
import { can, isLeader } from "@/lib/roles";
import { dbError, invalid, str, toFormError } from "@/lib/actions";
import { announcementSchema, parseCommittee } from "@/lib/schemas/forms";
import type { FormState, Profile } from "@/lib/types";

function check(profile: Profile, committeeId: number | null, priority: string) {
  if (isLeader(profile)) return null;
  if (committeeId === null) return "Pranešimus visai tarybai skelbia prezidentė, viceprezidentas ir administratorius.";
  if (committeeId !== profile.committee_id) return "Galite skelbti tik savo komitetui.";
  if (priority === "critical") return "Administracijos pranešimus skelbia tarybos vadovybė.";
  return null;
}

function read(fd: FormData) {
  return announcementSchema.safeParse({ title: str(fd, "title"), body: str(fd, "body"), priority: str(fd, "priority") || "normal", committee: str(fd, "committee") });
}

export async function createAnnouncement(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const { supabase, profile } = await requireActor(can.postAnnouncements);
    const parsed = read(fd);
    if (!parsed.success) return invalid(parsed.error);
    const committeeId = parseCommittee(parsed.data.committee);
    const denied = check(profile, committeeId, parsed.data.priority);
    if (denied) return { ok: false, error: denied };
    const { error } = await supabase.from("announcements").insert({ title: parsed.data.title, body: parsed.data.body, priority: parsed.data.priority, committee_id: committeeId });
    if (error) return dbError(error);
  } catch (e) {
    return toFormError(e);
  }
  revalidatePath("/", "layout");
  redirect("/announcements?created=1");
}

export async function updateAnnouncement(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const { supabase, profile } = await requireActor(can.postAnnouncements);
    const parsed = read(fd);
    if (!parsed.success) return invalid(parsed.error);
    const committeeId = parseCommittee(parsed.data.committee);
    const denied = check(profile, committeeId, parsed.data.priority);
    if (denied) return { ok: false, error: denied };
    const { data, error } = await supabase
      .from("announcements")
      .update({ title: parsed.data.title, body: parsed.data.body, priority: parsed.data.priority, committee_id: committeeId })
      .eq("id", str(fd, "id"))
      .select("id");
    if (error) return dbError(error);
    if (!data?.length) return { ok: false, error: "Pranešimas nerastas arba neturite teisių jo keisti." };
  } catch (e) {
    return toFormError(e);
  }
  revalidatePath("/", "layout");
  redirect("/announcements?updated=1");
}

export async function deleteAnnouncement(id: string): Promise<FormState> {
  try {
    const { supabase } = await requireActor(can.postAnnouncements);
    const { data, error } = await supabase.from("announcements").delete().eq("id", id).select("id");
    if (error) return dbError(error);
    if (!data?.length) return { ok: false, error: "Pranešimas nerastas arba neturite teisių jo šalinti." };
  } catch (e) {
    return toFormError(e);
  }
  revalidatePath("/", "layout");
  redirect("/announcements?deleted=1");
}
