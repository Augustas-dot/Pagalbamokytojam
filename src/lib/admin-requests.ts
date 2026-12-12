import "server-only";
import { createClient } from "@/lib/supabase/server";
import { addDays, todayInVilnius } from "@/lib/format";
import { IN_PROGRESS_STATUSES, OPEN_STATUSES, PRIORITY_META, STATUS_ORDER, WAITING_TEACHER_STATUSES } from "@/lib/status";
import { isRequestCategory } from "@/lib/requests/categories";
import type { RequestStatus } from "@/lib/types";

export type AdminRequestFilters = {
  q: string;
  status: string;
  category: string;
  due: string;
  sort: string;
  teacher: string;
};

export function parseFilters(sp: Record<string, string | string[] | undefined>): AdminRequestFilters {
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]?.[0] : sp[k]) ?? "";
  return { q: one("q").slice(0, 100), status: one("status") || "open", category: one("category"), due: one("due"), sort: one("sort") || "newest", teacher: one("teacher") };
}

/** Administratoriaus užklausų sąrašas su paieška, filtrais ir rikiavimu. */
export async function queryAdminRequests(f: AdminRequestFilters, limit = 500) {
  const supabase = await createClient();
  let q = supabase
    .from("requests")
    .select("id, request_number, title, category, status, priority, due_date, event_date, created_at, updated_at, user_id, profiles!requests_user_id_fkey(full_name, email)")
    .limit(limit);

  // Būsena
  if (f.status === "open") q = q.in("status", OPEN_STATUSES);
  else if (f.status === "active") q = q.in("status", IN_PROGRESS_STATUSES);
  else if (f.status === "waiting") q = q.in("status", WAITING_TEACHER_STATUSES);
  else if ((STATUS_ORDER as string[]).includes(f.status)) q = q.eq("status", f.status as RequestStatus);

  if (f.category && isRequestCategory(f.category)) q = q.eq("category", f.category);
  if (/^[0-9a-f-]{36}$/i.test(f.teacher)) q = q.eq("user_id", f.teacher);

  // Terminas
  const today = todayInVilnius();
  if (f.due === "overdue") q = q.lt("due_date", today).in("status", OPEN_STATUSES);
  else if (f.due === "today") q = q.eq("due_date", today);
  else if (f.due === "week") q = q.gte("due_date", today).lte("due_date", addDays(today, 7));
  else if (f.due === "none") q = q.is("due_date", null);

  // Paieška: numeris, pavadinimas arba mokytojo vardas
  const term = f.q.replace(/[%,()*\\]/g, " ").trim();
  if (term) {
    const { data: people } = await supabase.from("profiles").select("id").or(`full_name.ilike.%${term}%,email.ilike.%${term}%`).limit(50);
    const ids = (people ?? []).map((p) => p.id);
    const parts = [`title.ilike.%${term}%`, `request_number.ilike.%${term}%`];
    if (ids.length) parts.push(`user_id.in.(${ids.join(",")})`);
    q = q.or(parts.join(","));
  }

  // Rikiavimas
  if (f.sort === "oldest") q = q.order("created_at", { ascending: true });
  else if (f.sort === "due") q = q.order("due_date", { ascending: true, nullsFirst: false }).order("created_at", { ascending: false });
  else q = q.order("created_at", { ascending: false });

  const { data } = await q;
  let rows = data ?? [];
  if (f.sort === "priority") {
    rows = [...rows].sort((a, b) => PRIORITY_META[b.priority].rank - PRIORITY_META[a.priority].rank || b.created_at.localeCompare(a.created_at));
  }
  return rows;
}

export type AdminRequestRow = Awaited<ReturnType<typeof queryAdminRequests>>[number];
