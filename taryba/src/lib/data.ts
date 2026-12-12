import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Committee } from "@/lib/types";

/** Komitetai, kuriuos naudotojas mato (RLS). */
export const getCommittees = cache(async (): Promise<Committee[]> => {
  const supabase = await createClient();
  const { data } = await supabase.from("committees").select("*").order("sort_order");
  return data ?? [];
});

export async function committeeMap() {
  const list = await getCommittees();
  return new Map(list.map((c) => [c.id, c]));
}

export const getSettings = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("app_settings").select("*").eq("id", 1).maybeSingle();
  return data;
});

/** Profilių vardai pagal ID (tik matomi per RLS). */
export async function profileNames(ids: (string | null | undefined)[]) {
  const unique = [...new Set(ids.filter((x): x is string => !!x))];
  if (!unique.length) return new Map<string, { first_name: string; last_name: string }>();
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("id, first_name, last_name").in("id", unique);
  return new Map((data ?? []).map((p) => [p.id, p]));
}
