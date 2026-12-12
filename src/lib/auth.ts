import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

/**
 * Dabartinis naudotojas ir jo profilis. JWT patikrinamas (getClaims),
 * profilis skaitomas per RLS. Rezultatas talpinamas vienai užklausai.
 */
export const getCurrentUser = cache(async (): Promise<{ id: string; profile: Profile } | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (!profile) return null;
  return { id: userId, profile };
});

function guardStatus(profile: Profile) {
  if (profile.account_status !== "active") redirect("/account-status");
}

/** Mokytojo puslapiams. */
export async function requireTeacherPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  guardStatus(user.profile);
  if (user.profile.role === "admin") redirect("/admin/dashboard");
  return user.profile;
}

/** Administratoriaus puslapiams. */
export async function requireAdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  guardStatus(user.profile);
  if (user.profile.role !== "admin") redirect("/app/dashboard");
  return user.profile;
}

export class AuthError extends Error {}

/**
 * Serverio veiksmams: grąžina naudotojo profilį ir Supabase klientą,
 * arba meta AuthError. Kiekvienas veiksmas privalo jį iškviesti.
 */
export async function requireActor(role?: "admin" | "teacher") {
  const user = await getCurrentUser();
  if (!user || user.profile.account_status !== "active") {
    throw new AuthError("Prisijunkite iš naujo.");
  }
  if (role && user.profile.role !== role) {
    throw new AuthError("Neturite teisių atlikti šį veiksmą.");
  }
  const supabase = await createClient();
  return { supabase, profile: user.profile };
}

export function homePathFor(profile: Pick<Profile, "role">) {
  return profile.role === "admin" ? "/admin/dashboard" : "/app/dashboard";
}
