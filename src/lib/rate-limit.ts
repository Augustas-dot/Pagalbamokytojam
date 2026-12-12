import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Paprastas piktnaudžiavimo ribojimas duomenų bazėje.
 * Grąžina true, jei veiksmą atlikti leidžiama.
 */
export async function rateLimit(key: string, max: number, windowSeconds: number) {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("check_rate_limit", {
    p_key: key,
    p_max: max,
    p_window_seconds: windowSeconds,
  });
  if (error) {
    console.error("rate limit check failed", error.message);
    return true; // nesulaužome pagrindinio veikimo dėl ribotuvo klaidos
  }
  return data === true;
}

export async function clientIp() {
  const { headers } = await import("next/headers");
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}
