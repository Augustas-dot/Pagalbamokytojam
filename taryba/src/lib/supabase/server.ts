import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { assertEnv, publicEnv } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Supabase klientas serverio komponentams, veiksmams ir maršrutams.
 * Veikia prisijungusio naudotojo vardu – taikomos RLS taisyklės.
 */
export async function createClient() {
  assertEnv();
  const cookieStore = await cookies();
  return createServerClient<Database>(publicEnv.supabaseUrl, publicEnv.supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Iškviesta iš serverio komponento – sesiją atnaujina proxy.
        }
      },
    },
  });
}
