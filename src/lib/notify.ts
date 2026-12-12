import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/** Pranešimas visiems aktyviems administratoriams (iš serverio kodo). */
export async function notifyAdmins(type: string, title: string, content: string, requestId: string | null = null) {
  const admin = createAdminClient();
  const { data: admins } = await admin.from("profiles").select("id").eq("role", "admin").eq("account_status", "active");
  if (!admins?.length) return;
  await admin.from("notifications").insert(
    admins.map((a) => ({ user_id: a.id, type, title: title.slice(0, 200), content: content.slice(0, 1000), related_request_id: requestId })),
  );
}

export async function notifyUser(userId: string, type: string, title: string, content: string, requestId: string | null = null) {
  const admin = createAdminClient();
  await admin.from("notifications").insert({ user_id: userId, type, title: title.slice(0, 200), content: content.slice(0, 1000), related_request_id: requestId });
}
