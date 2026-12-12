import "server-only";
import { createClient } from "@/lib/supabase/server";
import { ROLE_ORDER } from "@/lib/roles";
import type { AccountStatus, Role } from "@/lib/types";

export type MemberQuery = { q?: string; committee?: string; role?: string; status?: string };

const STATUSES: AccountStatus[] = ["pending", "active", "inactive", "rejected"];

/** Narių paieška (RLS riboja matomumą). */
export async function searchMembers(sp: MemberQuery, opts: { allowedStatuses: AccountStatus[]; limit?: number }) {
  const supabase = await createClient();
  let q = supabase.from("profiles").select("*", { count: "exact" });
  const status = sp.status && STATUSES.includes(sp.status as AccountStatus) && opts.allowedStatuses.includes(sp.status as AccountStatus) ? (sp.status as AccountStatus) : null;
  q = status ? q.eq("status", status) : q.in("status", opts.allowedStatuses);
  if (sp.committee === "none") q = q.is("committee_id", null);
  else if (sp.committee && /^\d{1,4}$/.test(sp.committee)) q = q.eq("committee_id", Number(sp.committee));
  if (sp.role && ROLE_ORDER.includes(sp.role as Role)) q = q.eq("role", sp.role as Role);
  const term = (sp.q ?? "").trim().slice(0, 80).replace(/[%,()*\\]/g, " ").trim();
  if (term) {
    const like = `%${term}%`;
    q = q.or(`first_name.ilike.${like},last_name.ilike.${like},class_name.ilike.${like},email.ilike.${like}`);
  }
  const { data, count } = await q.order("last_name").order("first_name").limit(opts.limit ?? 500);
  return { members: data ?? [], count: count ?? 0 };
}
