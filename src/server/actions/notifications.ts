"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActor } from "@/lib/auth";
import { UUID_RE } from "@/lib/files";

/** Pažymi pranešimą perskaitytu ir atidaro susijusią užklausą. */
export async function openNotification(formData: FormData) {
  const id = z.string().regex(UUID_RE).parse(formData.get("id"));
  const { supabase, profile } = await requireActor();
  const { data } = await supabase.from("notifications").update({ is_read: true }).eq("id", id).select("related_request_id").maybeSingle();
  const base = profile.role === "admin" ? "/admin" : "/app";
  if (data?.related_request_id) redirect(`${base}/requests/${data.related_request_id}`);
  if (profile.role === "admin") redirect("/admin/teachers");
  redirect(`${base}/notifications`);
}

export async function markAllNotificationsRead() {
  const { supabase, profile } = await requireActor();
  await supabase.from("notifications").update({ is_read: true }).eq("user_id", profile.id).eq("is_read", false);
  revalidatePath(profile.role === "admin" ? "/admin" : "/app", "layout");
}

export async function deleteReadNotifications() {
  const { supabase, profile } = await requireActor();
  await supabase.from("notifications").delete().eq("user_id", profile.id).eq("is_read", true);
  revalidatePath(profile.role === "admin" ? "/admin" : "/app", "layout");
}
