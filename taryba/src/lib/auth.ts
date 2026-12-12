import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";
import { can } from "@/lib/roles";

/**
 * Dabartinis naudotojas ir jo profilis. JWT patikrinamas (getClaims),
 * profilis skaitomas per RLS. Rezultatas talpinamas vienai užklausai.
 */
export const getCurrentUser = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  return profile ?? null;
});

/** Vidiniams puslapiams: tik prisijungę IR patvirtinti nariai. */
export async function requireMember() {
  const profile = await getCurrentUser();
  if (!profile) redirect("/login");
  if (profile.status !== "active") redirect("/pending");
  return profile;
}

/** Puslapiams, kuriems reikia papildomų teisių. */
export async function requirePermission(check: (p: Profile) => boolean) {
  const profile = await requireMember();
  if (!check(profile)) redirect("/dashboard?denied=1");
  return profile;
}

export const requireAdmin = () => requirePermission(can.admin);

export class AuthError extends Error {}

/**
 * Serverio veiksmams: grąžina profilį ir Supabase klientą arba meta
 * AuthError. Kiekvienas veiksmas privalo jį iškviesti – net jei mygtukas
 * sąsajoje nerodomas.
 */
export async function requireActor(check?: (p: Profile) => boolean) {
  const profile = await getCurrentUser();
  if (!profile || profile.status !== "active") throw new AuthError("Sesija baigėsi. Prisijunkite iš naujo.");
  if (check && !check(profile)) throw new AuthError("Neturite teisių atlikti šio veiksmo.");
  const supabase = await createClient();
  return { supabase, profile };
}
