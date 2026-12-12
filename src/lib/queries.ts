import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { ActivityRow, Deliverable, InternalNote, Message, RequestFile, RequestLink, RequestRow } from "@/lib/types";

/** Neperskaitytų pranešimų skaičius. */
export async function getUnreadNotificationCount(userId: string) {
  const supabase = await createClient();
  const { count } = await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("is_read", false);
  return count ?? 0;
}

export type RequestListItem = Pick<
  RequestRow,
  "id" | "request_number" | "title" | "category" | "status" | "priority" | "due_date" | "event_date" | "created_at" | "updated_at" | "user_id"
> & { unread: number; teacher?: { full_name: string; email: string } | null };

const LIST_COLUMNS = "id, request_number, title, category, status, priority, due_date, event_date, created_at, updated_at, user_id";

/** Neperskaitytų žinučių skaičius kiekvienai užklausai (nuo kito asmens). */
export async function unreadByRequest(requestIds: string[], viewerId: string, viewerIsAdmin: boolean, owners: Map<string, string>) {
  const out = new Map<string, number>();
  if (!requestIds.length) return out;
  const supabase = await createClient();
  const { data } = await supabase.from("messages").select("request_id, sender_id").in("request_id", requestIds).is("read_at", null);
  for (const m of data ?? []) {
    const fromOther = viewerIsAdmin ? m.sender_id === owners.get(m.request_id) : m.sender_id !== viewerId;
    if (fromOther) out.set(m.request_id, (out.get(m.request_id) ?? 0) + 1);
  }
  return out;
}

export async function getTeacherRequests(userId: string, opts: { limit?: number; adminViewerId?: string } = {}) {
  const supabase = await createClient();
  let q = supabase.from("requests").select(LIST_COLUMNS).eq("user_id", userId).order("created_at", { ascending: false });
  if (opts.limit) q = q.limit(opts.limit);
  const { data } = await q;
  const rows = data ?? [];
  const unread = await unreadByRequest(
    rows.map((r) => r.id),
    opts.adminViewerId ?? userId,
    Boolean(opts.adminViewerId),
    new Map(rows.map((r) => [r.id, r.user_id])),
  );
  return rows.map((r) => ({ ...r, unread: unread.get(r.id) ?? 0 })) satisfies RequestListItem[];
}

export type MessageWithFiles = Message & { files: RequestFile[]; senderName: string; isOwn: boolean; fromTeacher: boolean };

export type RequestDetail = {
  request: RequestRow;
  teacher: { id: string; full_name: string; email: string } | null;
  originalFiles: RequestFile[];
  additionalFiles: RequestFile[];
  links: RequestLink[];
  messages: MessageWithFiles[];
  deliverables: Deliverable[];
  activity: (ActivityRow & { actorName: string })[];
  notes: (InternalNote & { authorName: string })[];
};

/**
 * Visa užklausos informacija. Prieiga ribojama RLS – mokytojas gauna tik
 * savo užklausą ir nemato vidinių pastabų bei vidinės istorijos.
 */
export async function getRequestDetail(id: string, viewer: { id: string; role: "teacher" | "admin" }): Promise<RequestDetail | null> {
  const supabase = await createClient();
  const { data: request } = await supabase.from("requests").select("*").eq("id", id).maybeSingle();
  if (!request) return null;

  const isAdmin = viewer.role === "admin";
  const [files, links, messages, deliverables, activity, notes, teacher] = await Promise.all([
    supabase.from("request_files").select("*").eq("request_id", id).order("sort_order").order("created_at"),
    supabase.from("request_links").select("*").eq("request_id", id).order("created_at"),
    supabase.from("messages").select("*").eq("request_id", id).order("created_at"),
    supabase.from("deliverables").select("*").eq("request_id", id).order("version_number", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("request_activity").select("*").eq("request_id", id).order("created_at", { ascending: false }).limit(100),
    isAdmin ? supabase.from("internal_notes").select("*").eq("request_id", id).order("created_at", { ascending: false }) : Promise.resolve({ data: [] as InternalNote[] }),
    supabase.from("profiles").select("id, full_name, email").eq("id", request.user_id).maybeSingle(),
  ]);

  // Vardai: administratorius mato visus profilius, mokytojas – tik savo.
  const names = new Map<string, string>();
  if (teacher.data) names.set(teacher.data.id, teacher.data.full_name);
  if (isAdmin) {
    const ids = new Set<string>();
    (messages.data ?? []).forEach((m) => m.sender_id && ids.add(m.sender_id));
    (activity.data ?? []).forEach((a) => a.actor_id && ids.add(a.actor_id));
    (notes.data ?? []).forEach((n) => n.admin_id && ids.add(n.admin_id));
    const missing = [...ids].filter((x) => !names.has(x));
    if (missing.length) {
      const { data: people } = await supabase.from("profiles").select("id, full_name").in("id", missing);
      (people ?? []).forEach((p) => names.set(p.id, p.full_name));
    }
  }

  const nameFor = (uid: string | null) => {
    if (!uid) return "Sistema";
    if (uid === viewer.id) return "Jūs";
    if (uid === request.user_id) return names.get(uid) ?? "Mokytojas";
    return isAdmin ? (names.get(uid) ?? "Administratorius") : "Administratorius";
  };

  const allFiles = files.data ?? [];
  const byMessage = new Map<string, RequestFile[]>();
  allFiles.forEach((f) => {
    if (f.message_id) byMessage.set(f.message_id, [...(byMessage.get(f.message_id) ?? []), f]);
  });

  return {
    request,
    teacher: teacher.data ?? null,
    originalFiles: allFiles.filter((f) => f.file_category === "original"),
    additionalFiles: allFiles.filter((f) => f.file_category === "additional"),
    links: links.data ?? [],
    messages: (messages.data ?? []).map((m) => ({
      ...m,
      files: byMessage.get(m.id) ?? [],
      senderName: nameFor(m.sender_id),
      isOwn: m.sender_id === viewer.id,
      fromTeacher: m.sender_id === request.user_id,
    })),
    deliverables: deliverables.data ?? [],
    activity: (activity.data ?? []).map((a) => ({ ...a, actorName: nameFor(a.actor_id) })),
    notes: (notes.data ?? []).map((n) => ({ ...n, authorName: nameFor(n.admin_id) })),
  };
}
